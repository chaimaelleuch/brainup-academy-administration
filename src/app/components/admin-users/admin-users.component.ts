import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminOperationsService, ManagedUser, PermissionGrant } from '../../admin/admin-operations.service';
import { AdminProfile, SupabaseAuthService } from '../../auth/supabase-auth.service';
import { PermissionDirective } from '../../auth/permission.directive';
import { DataTableComponent, TableAction, TableColumn } from '../data-table/data-table.component';

@Component({ selector: 'app-admin-users', standalone: true, imports: [ReactiveFormsModule, DataTableComponent, PermissionDirective], templateUrl: './admin-users.component.html', styleUrl: './admin-users.component.css' })
export class AdminUsersComponent implements OnInit {
  readonly users = signal<ManagedUser[]>([]);
  readonly profile = signal<AdminProfile | null>(null);
  readonly selected = signal<ManagedUser | null>(null);
  readonly permissions = signal<PermissionGrant[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly createOpen = signal(false);
  readonly createPermissions = signal<PermissionGrant[]>([]);
  readonly createForm;
  readonly createPasswordForm;
  readonly editForm;
  readonly modules = [
    { key: 'bookings', label: 'Réservations' }, { key: 'calls', label: 'Appels' }, { key: 'interviews', label: 'Entretiens' },
    { key: 'enrollments', label: 'Inscriptions' }, { key: 'payments', label: 'Paiements' }, { key: 'receipts', label: 'Reçus' },
    { key: 'accounting', label: 'Comptabilité' }, { key: 'schedule', label: 'Emploi du temps' },
    { key: 'users', label: 'Utilisateurs' }, { key: 'settings', label: 'Paramètres' }, { key: 'audit', label: 'Audit' }
  ];
  readonly permissionActions = [
    { key: 'can_view', label: 'Voir' }, { key: 'can_create', label: 'Ajouter' }, { key: 'can_update', label: 'Modifier' },
    { key: 'can_delete', label: 'Supprimer / annuler' }, { key: 'can_export', label: 'Exporter Excel' }
  ] as const;
  readonly columns: TableColumn[] = [
    { key: 'full_name', label: 'Nom' }, { key: 'email', label: 'E-mail' }, { key: 'role_name', label: 'Rôle' },
    { key: 'is_active', label: 'Accès', value: (row) => row['is_active'] ? 'Actif' : 'Désactivé' },
    { key: 'created_at', label: 'Créé le', value: (row) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Tunis', dateStyle: 'short' }).format(new Date(String(row['created_at']))) }
  ];
readonly tableActions: TableAction[] = [
  {
    id: 'edit',
    label: 'Modifier',
    requiredAction: 'update',
    visible: (row) =>
      this.isPrincipal &&
      String(row['role_name']).trim().toLocaleLowerCase('fr') !== 'administrateur principal'
  },
  {
    id: 'delete',
    label: 'Supprimer',
    requiredAction: 'delete',
    visible: (row) =>
      this.isPrincipal &&
      String(row['role_name']).trim().toLocaleLowerCase('fr') !== 'administrateur principal'
  }
];
  get isPrincipal(): boolean { return this.profile()?.role_name.trim().toLocaleLowerCase('fr') === 'administrateur principal'; }
  get userRows(): Record<string, unknown>[] { return this.users() as unknown as Record<string, unknown>[]; }

  constructor(private readonly formBuilder: FormBuilder, private readonly operations: AdminOperationsService, private readonly auth: SupabaseAuthService) {
    this.createForm = this.formBuilder.nonNullable.group({ full_name: ['', Validators.required], email: ['', [Validators.required, Validators.email]] });
    this.createPasswordForm = this.formBuilder.nonNullable.group({ password: ['', [Validators.required, Validators.minLength(10)]], confirmation: ['', Validators.required] });
    this.editForm = this.formBuilder.nonNullable.group({ full_name: ['', Validators.required], role_name: ['Assistant', Validators.required], is_active: [true] });
  }
  async ngOnInit(): Promise<void> { await this.load(); }
  async load(): Promise<void> {
    this.loading.set(true); this.error.set('');
    try { const [users, profile] = await Promise.all([this.operations.getManagedUsers(), this.auth.getProfile()]); this.users.set(users); this.profile.set(profile); }
    catch (error) { this.error.set(this.errorMessage(error)); }
    finally { this.loading.set(false); }
  }
  openCreate(): void { this.selected.set(null); this.createForm.reset({ full_name: '', email: '' }); this.createPasswordForm.reset({ password: '', confirmation: '' }); this.createPermissions.set(this.emptyPermissions()); this.createOpen.set(true); }
  editUser(id: string): void {
    const user = this.users().find((item) => item.id === id);
    if (!user || user.role_name.trim().toLocaleLowerCase('fr') === 'administrateur principal') return;
    this.selected.set(user); this.createOpen.set(false);
    this.editForm.reset({ full_name: user.full_name, role_name: user.role_name, is_active: user.is_active });
    this.permissions.set(this.mergePermissions(user.permissions));
  }
onRowAction(event: { actionId: string; row: Record<string, unknown> }): void {
  const id = String(event.row['id']);

  if (event.actionId === 'edit') {
    this.editUser(id);
  }

  if (event.actionId === 'delete') {
    void this.deleteUser(id);
  }
}
  togglePermission(target: 'create' | 'edit', moduleKey: string, action: typeof this.permissionActions[number]['key'], checked: boolean): void {
    const source = target === 'create' ? this.createPermissions : this.permissions;
    source.update((grants) => grants.map((grant) => grant.module_key === moduleKey ? { ...grant, [action]: checked } : grant));
  }
  async deleteUser(id: string): Promise<void> {
  if (!this.isPrincipal || this.saving()) return;

  const user = this.users().find(item => item.id === id);

  if (!user) return;

  if (
    user.role_name.trim().toLocaleLowerCase('fr') ===
    'administrateur principal'
  ) {
    this.error.set('Impossible de supprimer l’Administrateur principal.');
    return;
  }

  const confirmed = window.confirm(
    `Voulez-vous vraiment supprimer le compte de ${user.full_name} (${user.email}) ?\n\nCette action est irréversible.`
  );

  if (!confirmed) return;

  this.saving.set(true);
  this.error.set('');
  this.notice.set('');

  try {
    await this.operations.deleteManagedUser(user.id);

    this.notice.set(`Le compte de ${user.full_name} a été supprimé.`);

    if (this.selected()?.id === user.id) {
      this.selected.set(null);
    }

    await this.load();

  } catch (error) {
    this.error.set(this.errorMessage(error));
  } finally {
    this.saving.set(false);
  }
}
  async createUser(): Promise<void> {
    if (!this.isPrincipal || this.saving()) return;
    if (this.createForm.invalid || this.createPasswordForm.invalid) {
      this.createForm.markAllAsTouched();
      this.createPasswordForm.markAllAsTouched();
      this.error.set('Vérifiez le nom complet, l’adresse e-mail et le mot de passe (10 caractères minimum).');
      return;
    }
    this.saving.set(true); this.error.set(''); this.notice.set('');
    try {
      const value = this.createForm.getRawValue();
      const password = this.createPasswordForm.controls.password.value;
      if (password !== this.createPasswordForm.controls.confirmation.value) {
        this.createPasswordForm.controls.confirmation.markAsTouched();
        throw new Error('Les mots de passe ne correspondent pas.');
      }
      await this.operations.createManagedUser(value.email, value.full_name, password, this.createPermissions());
      this.createOpen.set(false); this.createPasswordForm.reset({ password: '', confirmation: '' });
      this.notice.set(`Compte créé. ${value.email} peut se connecter immédiatement avec le mot de passe défini.`); await this.load();
    } catch (error) { this.error.set(this.errorMessage(error)); }
    finally { this.saving.set(false); }
  }
  async saveUser(): Promise<void> {
    const user = this.selected();
    if (!this.isPrincipal || !user || this.editForm.invalid || this.saving()) return;
    this.saving.set(true); this.error.set(''); this.notice.set('');
    try {
      const value = this.editForm.getRawValue();
      await this.operations.saveManagedUser(user.id, value, this.permissions());
      this.notice.set(`Profil et permissions de ${value.full_name} enregistrés.`); this.selected.set(null); await this.load();
    } catch (error) { this.error.set(this.errorMessage(error)); }
    finally { this.saving.set(false); }
  }
  async resetAccess(user: ManagedUser): Promise<void> {
    if (!this.isPrincipal || !user.email) return;
    this.error.set(''); this.notice.set('');
    try { await this.operations.resetManagedUserAccess(user.email, `${window.location.origin}/admin/reinitialiser`); this.notice.set(`E-mail de réinitialisation envoyé à ${user.email}.`); }
    catch (error) { this.error.set(this.errorMessage(error)); }
  }
  cancelEdit(): void { this.selected.set(null); this.createOpen.set(false); this.createPasswordForm.reset({ password: '', confirmation: '' }); this.error.set(''); }
  hasPermission(target: 'create' | 'edit', moduleKey: string, action: typeof this.permissionActions[number]['key']): boolean {
    const grants = target === 'create' ? this.createPermissions() : this.permissions();
    return grants.find((grant) => grant.module_key === moduleKey)?.[action] ?? false;
  }
  private emptyPermissions(): PermissionGrant[] { return this.modules.map((module) => ({ module_key: module.key, can_view: false, can_create: false, can_update: false, can_delete: false, can_export: false })); }
  private mergePermissions(existing: PermissionGrant[]): PermissionGrant[] {
    return this.emptyPermissions().map((base) => ({ ...base, ...(existing.find((grant) => grant.module_key === base.module_key) ?? {}) }));
  }
  private errorMessage(error: unknown): string { return error instanceof Error ? error.message : 'Erreur Supabase. Vérifiez le rôle Administrateur principal.'; }
}
