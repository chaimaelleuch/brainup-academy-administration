import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const modules = new Set(['bookings', 'calls', 'interviews', 'enrollments', 'payments', 'receipts', 'accounting', 'schedule', 'users', 'settings', 'audit']);
const actions = ['can_view', 'can_create', 'can_update', 'can_delete', 'can_export'] as const;

function respond(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return respond({ error: 'Méthode non autorisée.' }, 405);

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return respond({ error: 'Authentification requise.' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return respond({ error: 'Configuration serveur incomplète.' }, 500);

  const token = authorization.slice(7);
  const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return respond({ error: 'Session invalide.' }, 401);

  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: actor, error: actorError } = await admin.from('profiles')
    .select('id,role_name,is_active').eq('id', authData.user.id).maybeSingle();
  if (actorError || !actor?.is_active || actor.role_name.trim().toLocaleLowerCase('fr') !== 'administrateur principal') {
    return respond({ error: 'Seul l’Administrateur principal peut créer un compte.' }, 403);
  }

  let body: { email?: string; fullName?: string; password?: string; permissions?: unknown };
  try { body = await request.json(); } catch { return respond({ error: 'Corps JSON invalide.' }, 400); }
  const email = body.email?.trim().toLowerCase();
  const fullName = body.fullName?.trim();
  const password = body.password;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !fullName || fullName.length > 120
    || !password || password.length < 10 || !Array.isArray(body.permissions)) {
    return respond({ error: 'Nom, e-mail, mot de passe (10 caractères minimum) ou permissions invalides.' }, 400);
  }

  const permissions = body.permissions as Record<string, unknown>[];
  if (permissions.some((permission) => typeof permission.module_key !== 'string' || !modules.has(permission.module_key)
    || actions.some((action) => permission[action] !== undefined && typeof permission[action] !== 'boolean'))) {
    return respond({ error: 'Une permission contient un module ou une valeur invalide.' }, 400);
  }
  if (new Set(permissions.map((permission) => permission.module_key)).size !== permissions.length) {
    return respond({ error: 'Un module de permission est sélectionné plusieurs fois.' }, 400);
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: fullName }
  });
  if (createError || !created.user) return respond({ error: createError?.message ?? 'Création du compte impossible.' }, 400);

  const userId = created.user.id;
  const { data: profile, error: profileError } = await admin.from('profiles').update({
    email, full_name: fullName, role_name: 'Assistant', is_active: true
  }).eq('id', userId).select('id').maybeSingle();
  if (profileError || !profile) {
    await admin.auth.admin.deleteUser(userId);
    return respond({ error: profileError?.message ?? 'Le profil utilisateur n’a pas été créé.' }, 500);
  }

  const rows = permissions.map((permission) => ({
    user_id: userId,
    module_key: permission['module_key'],
    ...Object.fromEntries(actions.map((action) => [action, permission[action] === true]))
  }));
  if (rows.length) {
    const { error: permissionError } = await admin.from('user_permissions').insert(rows);
    if (permissionError) {
      await admin.auth.admin.deleteUser(userId);
      return respond({ error: permissionError.message }, 500);
    }
  }
  await admin.from('audit_logs').insert({
    actor_id: actor.id, action: 'CREATE', entity_table: 'profiles', entity_id: userId,
    after_data: { email, full_name: fullName, role_name: 'Assistant', is_active: true, permissions: rows }
  });
  return respond({ userId, email, message: 'Compte créé et activé. La connexion est immédiate.' }, 201);
});
