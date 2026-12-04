import { inject, Injectable } from '@angular/core';
import { SupabaseClient } from '@supabase/supabase-js';
import { SupabaseClientService } from '../core/supabase-client.service';

export interface AdminBooking extends Record<string, unknown> {
  id: string;
  reservation_number: string;
  slot_id: string;
  module_id: string;
  session_date: string;
  child_name: string;
  parent_name: string;
  parent_phone: string;
  remarks: string | null;
  created_at: string;
  module: { name: string } | null;
  slot: { age_group: string; starts_at: string; ends_at: string; capacity: number } | null;
  occupied: number;
  remaining: number;
  is_present: boolean;

}

export interface AdminCall extends Record<string, unknown> {
  id: string;
  parent_name: string;
  phone: string;
  child_name: string;
  child_age: number | null;
  interest: string | null;
  source: string;
  status_key: string;
  appointment_at: string | null;
  remarks: string | null;
  created_at: string;
  call_status: { label: string } | null;
}

export interface AdminInterview extends Record<string, unknown> {
  id: string;
  call_id: string | null;
  parent_name: string;
  phone: string;
  child_name: string;
  child_age: number | null;
  interest: string | null;
  appointment_at: string;
  status: string;
  remarks: string | null;
  created_at: string;
}

export interface AdminModule {
  id: string;
  name: string;
  weekday: number;
  is_active: boolean;
}

export interface AdminSlot {
  id: string;
  weekday: number;
  age_group: 'Enfant' | 'Adolescent';
  starts_at: string;
  ends_at: string;
  capacity: number;
}

export interface BlockedDate {
  blocked_date: string;
  reason: string | null;
}
export interface BlockedModuleDate {
  id: string;
  module_id: string;
  blocked_date: string;
  reason: string | null;
}
export interface AdminScheduleData {
  modules: AdminModule[];
  slots: AdminSlot[];
  slotModules: { slot_id: string; module_id: string }[];
  blockedDates: BlockedDate[];
  blockedModuleDates: BlockedModuleDate[];
}

export interface CallStatus { key: string; label: string; sort_order: number; is_active: boolean; }
export interface CallSource { name: string; is_active: boolean; sort_order: number; }
export interface InterviewStatus { label: string; is_active: boolean; sort_order: number; }
export interface PaymentMode { name: string; is_active: boolean; sort_order: number; }
export interface CustomField { id: string; module_key: string; field_key: string; label: string; field_type: 'text' | 'number' | 'date' | 'boolean' | 'select'; options: string[]; is_required: boolean; sort_order: number; is_active: boolean; }
export interface AcademySettings { name: string; address: string; phones: string[]; slogan: string; currency: 'TND'; timezone: 'Africa/Tunis'; dateFormat: 'DD/MM/YYYY'; }
export interface AppointmentScheduleSettings {
  weekdays: number[];
  opensAt: string;
  closesAt: string;
  pauseStartsAt: string;
  pauseEndsAt: string;
  slotMinutes: 30;
}
export interface AvailableInterviewSlot {
  appointment_date: string;
  starts_at: string;
  ends_at: string;
  appointment_at: string;
}

export interface AdminPlan { id: string; name: string; duration_months: number; price: number; }
export interface ReceiptTaxSettings { tax_identifier: string; fiscal_mention: string; }
export interface AdminEnrollment extends Record<string, unknown> {
  id: string; enrollment_number: string; parent_name: string; child_name: string; phone: string;
  address: string | null; child_age: number | null; plan_id: string; enrollment_date: string;
  start_date: string; end_date: string; total_amount: number; payment_method: string | null;
  next_due_date: string; renewed_from_id: string | null; last_contact_date: string | null;
  next_promise_date: string | null; internal_notes: string | null;
  plan: { name: string; duration_months: number; price: number } | null;
  total_paid: number; remaining_amount: number; last_payment_at: string | null; financial_status: string;
}
export interface AdminPayment extends Record<string, unknown> {
  id: string; payment_number: string; enrollment_id: string; amount: number; payment_method: string;
  account_id: string; paid_at: string; entry_kind: 'payment' | 'reversal'; reversed_payment_id: string | null; notes: string | null;
}
export interface AdminReceipt extends Record<string, unknown> {
  id: string; receipt_number: string; enrollment_id: string; payment_id: string; issued_at: string;
  parent_name: string; child_name: string; plan_name: string; enrollment_date: string;
  start_date: string; end_date: string; payment_amount: number; cumulative_paid: number;
  remaining_balance: number; enrollment_total_amount: number; payment_method: string; description: string; correction_of: string | null;
  tax_identifier: string; fiscal_mention: string;
}
export interface AdminAccount { id: string; name: string; account_type: 'Espèces' | 'Banque' | 'TPE'; opening_balance: number; }
export interface AdminExpense extends Record<string, unknown> {
  id: string; expense_date: string; category_id: string; description: string; amount: number;
  payment_method: string; supplier: string | null; attachment_path: string | null; account_id: string;
  is_paid: boolean; category: { name: string } | null;
}
export interface AdminCashMovement extends Record<string, unknown> {
  id: string; account_id: string; direction: 'in' | 'out'; movement_kind: string; amount: number;
  movement_date: string; description: string; payment_method: string | null; reference: string | null;
  source_type: string | null; source_id: string | null;
}
export interface AccountBalance extends AdminAccount { movement_balance: number; current_balance: number; }
export interface ManualRevenueInput { amount: number; description: string; paymentMethod: string; accountId: string; reference?: string; movementDate?: string; requestId?: string; }
export interface ExpenseInput { expenseDate: string; categoryId: string; description: string; amount: number; paymentMethod: string; supplier?: string; attachmentPath?: string; accountId: string; isPaid: boolean; }
export interface DashboardData {
  periodMonths: number;
  cards: { enrolled_students: number; active_trainings: number; bookings_today: number; interviews_upcoming: number; revenue_period: number; expenses_period: number; treasury_balance: number; remaining_total: number; parents_waiting: number; };
  financeByMonth: { month: string; revenue: number; expenses: number }[];
  enrollmentsByMonth: { month: string; total: number }[];
  bookingsByModule: { label: string; total: number }[];
  bookingsByAge: { label: string; total: number }[];
  expensesByCategory: { label: string; total: number }[];
  overduePayments: { enrollmentNumber: string; parent: string; child: string; phone: string; remaining: number; dueDate: string }[];
  endingSoon: { enrollmentNumber: string; parent: string; child: string; endDate: string }[];
  interviewsToday: { parent: string; child: string; phone: string; appointmentAt: string }[];
  fullSessions: { date: string; module: string; startsAt: string; ageGroup: string; reserved: number; capacity: number }[];
}
export interface ManagedUser {
  id: string; email: string | null; full_name: string; role_name: string; is_active: boolean; created_at: string;
  permissions: { module_key: string; can_view: boolean; can_create: boolean; can_update: boolean; can_delete: boolean; can_export: boolean }[];
}
export interface PermissionGrant { module_key: string; can_view: boolean; can_create: boolean; can_update: boolean; can_delete: boolean; can_export: boolean; }
export interface AdminAuditLog {
  id: number; actor_id: string | null; action: string; entity_table: string; entity_id: string | null;
  before_data: Record<string, unknown> | null; after_data: Record<string, unknown> | null; created_at: string;
  actor: { full_name: string; email: string | null } | null;
}

@Injectable({ providedIn: 'root' })
export class AdminOperationsService {
  private readonly supabase = inject(SupabaseClientService);
  private readonly pageSize = 1000;
 
async updateBookingPresence(
  id: string,
  isPresent: boolean
): Promise<void> {
  const { error } = await this.client()
    .from('bookings')
    .update({ is_present: isPresent })
    .eq('id', id);

  if (error) throw error;
}
  async getBookings(): Promise<AdminBooking[]> {
    const records = await this.fetchAll<AdminBooking>((from, to) => this.client()
      .from('bookings')
      .select('id,reservation_number,slot_id,module_id,session_date,child_name,parent_name,parent_phone,remarks,created_at,is_present,module:modules(name),slot:schedule_slots(age_group,starts_at,ends_at,capacity)')      .order('session_date', { ascending: false })
      .range(from, to));
    const counts = new Map<string, number>();
    for (const booking of records) {
      const key = this.bookingKey(booking);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return records.map((booking) => {
      const occupied = counts.get(this.bookingKey(booking)) ?? 0;
      return { ...booking, occupied, remaining: Math.max((booking.slot?.capacity ?? 0) - occupied, 0) };
    });
  }

  async updateBooking(id: string, input: Pick<AdminBooking, 'child_name' | 'parent_name' | 'parent_phone' | 'remarks'>): Promise<void> {
    const { error } = await this.client().from('bookings').update(input).eq('id', id);
    if (error) throw error;
  }

  async deleteBooking(id: string): Promise<void> {
    const { error } = await this.client().from('bookings').delete().eq('id', id);
    if (error) throw error;
  }

  async getCalls(): Promise<AdminCall[]> {
    return this.fetchAll<AdminCall>((from, to) => this.client()
      .from('crm_calls')
      .select('id,parent_name,phone,child_name,child_age,interest,source,status_key,appointment_at,remarks,created_at,call_status:call_statuses(label)')
      .order('created_at', { ascending: false })
      .range(from, to));
  }

  async getCallStatuses(): Promise<CallStatus[]> {
    const { data, error } = await this.client().from('call_statuses')
      .select('key,label,sort_order,is_active').eq('is_active', true).order('sort_order');
    if (error) throw error;
    return (data ?? []) as CallStatus[];
  }

  async getAllCallStatuses(): Promise<CallStatus[]> {
    const { data, error } = await this.client().from('call_statuses').select('key,label,sort_order,is_active').order('sort_order');
    if (error) throw error;
    return (data ?? []) as CallStatus[];
  }

  async updateCallStatus(key: string, input: Partial<Pick<CallStatus, 'label' | 'is_active' | 'sort_order'>>): Promise<void> {
    const { error } = await this.client().from('call_statuses').update(input).eq('key', key);
    if (error) throw error;
  }

  async addCallStatus(input: Pick<CallStatus, 'key' | 'label' | 'sort_order'>): Promise<void> {
    const { error } = await this.client().from('call_statuses').insert({ ...input, is_active: true });
    if (error) throw error;
  }

  async getCallSources(): Promise<CallSource[]> {
    const { data, error } = await this.client().from('call_sources').select('name,is_active,sort_order').eq('is_active', true).order('sort_order');
    if (error) throw error;
    return (data ?? []) as CallSource[];
  }

  async getAllCallSources(): Promise<CallSource[]> {
    const { data, error } = await this.client().from('call_sources').select('name,is_active,sort_order').order('sort_order');
    if (error) throw error;
    return (data ?? []) as CallSource[];
  }

  async addCallSource(name: string): Promise<void> {
    const { error } = await this.client().from('call_sources').insert({ name: name.trim(), sort_order: 99 });
    if (error) throw error;
  }

  async setCallSourceActive(name: string, isActive: boolean): Promise<void> {
    const { error } = await this.client().from('call_sources').update({ is_active: isActive }).eq('name', name);
    if (error) throw error;
  }

  async getInterviewStatuses(): Promise<InterviewStatus[]> {
    const { data, error } = await this.client().from('interview_statuses').select('label,is_active,sort_order').order('sort_order');
    if (error) throw error;
    return (data ?? []) as InterviewStatus[];
  }

  async addInterviewStatus(label: string): Promise<void> {
    const { error } = await this.client().from('interview_statuses').insert({ label: label.trim(), sort_order: 99 });
    if (error) throw error;
  }

  async setInterviewStatusActive(label: string, isActive: boolean): Promise<void> {
    const { error } = await this.client().from('interview_statuses').update({ is_active: isActive }).eq('label', label);
    if (error) throw error;
  }

   // Modes de paiement fixes : aucune requête vers Supabase.
  async getPaymentModes(activeOnly = true): Promise<PaymentMode[]> {
    const modes: PaymentMode[] = [
      { name: 'Espèces', is_active: true, sort_order: 1 },
      { name: 'Virement bancaire', is_active: true, sort_order: 2 },
      { name: 'TPE', is_active: true, sort_order: 3 },
      { name: 'Chèque', is_active: true, sort_order: 4 }
    ];

    return activeOnly
      ? modes.filter(mode => mode.is_active)
      : modes;
  }

  // Les modes sont fixes : leur ajout depuis l'interface n'est pas disponible.
  async addPaymentMode(name: string): Promise<void> {
    throw new Error(
      `Le mode de paiement "${name}" ne peut pas être ajouté ici. Les modes sont définis dans le code.`
    );
  }

  // Les modes sont fixes : leur activation/désactivation n'est pas disponible.
  async setPaymentModeActive(name: string, isActive: boolean): Promise<void> {
    throw new Error(
      `Le mode de paiement "${name}" ne peut pas être modifié ici.`
    );
  }

  async getCustomFields(): Promise<CustomField[]> {
    const { data, error } = await this.client().from('custom_fields')
      .select('id,module_key,field_key,label,field_type,options,is_required,sort_order,is_active').order('module_key').order('sort_order');
    if (error) throw error;
    return (data ?? []) as CustomField[];
  }

  async addCustomField(input: Pick<CustomField, 'module_key' | 'field_key' | 'label' | 'field_type' | 'is_required'> & { options?: string[] }): Promise<void> {
    const { error } = await this.client().from('custom_fields').insert({ ...input, options: input.options ?? [], sort_order: 99, is_active: true });
    if (error) throw error;
  }

  async setCustomFieldActive(id: string, isActive: boolean): Promise<void> {
    const { error } = await this.client().from('custom_fields').update({ is_active: isActive }).eq('id', id);
    if (error) throw error;
  }

  async getAllFinancialAccounts(): Promise<(AdminAccount & { is_active: boolean })[]> {
    const { data, error } = await this.client().from('financial_accounts')
      .select('id,name,account_type,opening_balance,is_active').order('name');
    if (error) throw error;
    return (data ?? []) as (AdminAccount & { is_active: boolean })[];
  }

  async addFinancialAccount(input: Pick<AdminAccount, 'name' | 'account_type' | 'opening_balance'>): Promise<void> {
    const { error } = await this.client().from('financial_accounts').insert(input);
    if (error) throw error;
  }

  async updateFinancialAccount(id: string, input: Partial<Pick<AdminAccount, 'name' | 'account_type' | 'opening_balance'>> & { is_active?: boolean }): Promise<void> {
    const { error } = await this.client().from('financial_accounts').update(input).eq('id', id);
    if (error) throw error;
  }

  async getAcademySettings(): Promise<AcademySettings> {
    const { data, error } = await this.client().from('system_settings').select('setting_value').eq('setting_key', 'academy').single();
    if (error) throw error;
    return data.setting_value as AcademySettings;
  }

  async saveAcademySettings(settings: AcademySettings): Promise<void> {
    const { data: userData, error: userError } = await this.client().auth.getUser();
    if (userError) throw userError;
    const { error } = await this.client().from('system_settings').upsert({ setting_key: 'academy', setting_value: settings, updated_by: userData.user?.id ?? null });
    if (error) throw error;
  }

  async getAppointmentScheduleSettings(): Promise<AppointmentScheduleSettings> {
    const { data, error } = await this.client().from('system_settings')
      .select('setting_value').eq('setting_key', 'appointment_schedule').single();
    if (error) throw error;
    return data.setting_value as AppointmentScheduleSettings;
  }

  async saveAppointmentScheduleSettings(settings: AppointmentScheduleSettings): Promise<void> {
    const { data: userData, error: userError } = await this.client().auth.getUser();
    if (userError) throw userError;
    const { error } = await this.client().from('system_settings').upsert({
      setting_key: 'appointment_schedule', setting_value: settings, updated_by: userData.user?.id ?? null
    });
    if (error) throw error;
  }

  async getAvailableInterviewSlots(
    month: string,
    ignoreInterviewId: string | null = null,
    callId: string | null = null
  ): Promise<AvailableInterviewSlot[]> {
    const { data, error } = await this.client().rpc('get_available_interview_slots', {
      p_month: month,
      p_ignore_interview_id: ignoreInterviewId,
      p_call_id: callId
    });
    if (error) throw error;
    return (data ?? []) as AvailableInterviewSlot[];
  }

  async addCall(input: Pick<AdminCall, 'parent_name' | 'phone' | 'child_name' | 'child_age' | 'interest' | 'source' | 'remarks'>): Promise<void> {
    const { error } = await this.client().from('crm_calls').insert({ ...input, status_key: 'not_called' });
    if (error) throw error;
  }

  async updateCall(id: string, input: Partial<Pick<AdminCall, 'parent_name' | 'phone' | 'child_name' | 'child_age' | 'interest' | 'source' | 'status_key' | 'appointment_at' | 'remarks'>>): Promise<void> {
    const { error } = await this.client().from('crm_calls').update(input).eq('id', id);
    if (error) throw error;
  }

  async deleteCall(id: string): Promise<void> {
    const { error } = await this.client().from('crm_calls').delete().eq('id', id);
    if (error) throw error;
  }

  async getInterviews(): Promise<AdminInterview[]> {
    return this.fetchAll<AdminInterview>((from, to) => this.client()
      .from('interviews')
      .select('id,call_id,parent_name,phone,child_name,child_age,interest,appointment_at,status,remarks,created_at')
      .order('appointment_at')
      .range(from, to));
  }

  async addInterview(input: Pick<AdminInterview, 'parent_name' | 'phone' | 'child_name' | 'child_age' | 'interest' | 'appointment_at' | 'status' | 'remarks'>): Promise<void> {
    const { error } = await this.client().from('interviews').insert(input);
    if (error) throw error;
  }

  async updateInterview(id: string, input: Partial<Pick<AdminInterview, 'parent_name' | 'phone' | 'child_name' | 'child_age' | 'interest' | 'appointment_at' | 'status' | 'remarks'>>): Promise<void> {
    const { error } = await this.client().from('interviews').update(input).eq('id', id);
    if (error) throw error;
  }

  async deleteInterview(id: string): Promise<void> {
    const { error } = await this.client().from('interviews').delete().eq('id', id);
    if (error) throw error;
  }

async getScheduleData(): Promise<AdminScheduleData> {
  const [modules, slots, slotModules, blockedDates, blockedModuleDates] = await Promise.all([
    this.fetchAll<AdminModule>((from, to) => this.client().from('modules')
      .select('id,name,weekday,is_active')
      .order('sort_order')
      .range(from, to)),

    this.fetchAll<AdminSlot>((from, to) => this.client().from('schedule_slots')
      .select('id,weekday,age_group,starts_at,ends_at,capacity')
      .order('weekday')
      .order('starts_at')
      .range(from, to)),

    this.fetchAll<{ slot_id: string; module_id: string }>((from, to) => this.client().from('slot_modules')
      .select('slot_id,module_id')
      .range(from, to)),

    this.fetchAll<BlockedDate>((from, to) => this.client().from('blocked_dates')
      .select('blocked_date,reason')
      .order('blocked_date')
      .range(from, to)),

    this.fetchAll<BlockedModuleDate>((from, to) => this.client().from('blocked_module_dates')
      .select('id,module_id,blocked_date,reason')
      .order('blocked_date')
      .range(from, to))
  ]);

  return {
    modules,
    slots,
    slotModules,
    blockedDates,
    blockedModuleDates
  };
}

/**
 * Supprimer un module d'un créneau précis.
 * Ne supprime pas le module de la table modules.
 */
async removeModuleFromSlot(
  slotId: string,
  moduleId: string
): Promise<void> {
  const { error } = await this.client()
    .from('slot_modules')
    .delete()
    .eq('slot_id', slotId)
    .eq('module_id', moduleId);

  if (error) throw error;
}

/**
 * Ajouter un module à un créneau précis.
 */
async addModuleToSlot(
  slotId: string,
  moduleId: string
): Promise<void> {
  const { error } = await this.client()
    .from('slot_modules')
    .insert({
      slot_id: slotId,
      module_id: moduleId
    });

  if (error) {
    if (error.code === '23505') {
      throw new Error('Ce module est déjà associé à ce créneau.');
    }
    throw error;
  }
}

async blockModuleDate(moduleId: string, date: string, reason: string): Promise<void> {
  const { data: userData, error: userError } = await this.client().auth.getUser();

  if (userError) throw userError;

  const { error } = await this.client()
    .from('blocked_module_dates')
    .insert({
      module_id: moduleId,
      blocked_date: date,
      reason: reason.trim() || null,
      created_by: userData.user?.id ?? null
    });

  if (error) {
    if (error.code === '23505') {
      throw new Error('Ce module est déjà bloqué à cette date.');
    }
    throw error;
  }
}

async unblockModuleDate(id: string): Promise<void> {
  const { error } = await this.client()
    .from('blocked_module_dates')
    .delete()
    .eq('id', id);

  if (error) throw error;
}
  async getAllModules(): Promise<AdminModule[]> {
    return this.fetchAll<AdminModule>((from, to) => this.client().from('modules')
      .select('id,name,weekday,is_active').order('sort_order').range(from, to));
  }

  async createModule(name: string, weekday: number): Promise<void> {
    const { error } = await this.client().rpc('create_public_module', { p_name: name.trim(), p_weekday: weekday });
    if (error) throw error;
  }
async updateModule(
  id: string,
  name: string,
  weekday: number
): Promise<void> {

  const { error } = await this.client().rpc(
    'update_public_module',
    {
      p_module_id: id,
      p_name: name.trim(),
      p_weekday: weekday
    }
  );

  if (error) throw error;
}

async deleteModule(id: string): Promise<void> {

  const { error } = await this.client().rpc(
    'delete_public_module',
    {
      p_module_id: id
    }
  );

  if (error) throw error;
}

  async setModuleActive(id: string, isActive: boolean): Promise<void> {
    const { error } = await this.client().from('modules').update({ is_active: isActive }).eq('id', id);
    if (error) throw error;
  }

  async updateSlot(id: string, input: Pick<AdminSlot, 'starts_at' | 'ends_at' | 'capacity'>): Promise<void> {
    const { error } = await this.client().from('schedule_slots').update(input).eq('id', id);
    if (error) throw error;
  }

async deleteSlot(id: string): Promise<void> {

  const { error } = await this.client().rpc(
    'delete_schedule_slot',
    {
      p_slot_id: id
    }
  );

  if (error) throw error;
}

async createScheduleSlot(
  input: Pick<
    AdminSlot,
    'weekday' | 'age_group' | 'starts_at' | 'ends_at' | 'capacity'
  >
): Promise<void> {

  const { error } = await this.client().rpc(
    'create_schedule_slot',
    {
      p_weekday: input.weekday,
      p_age_group: input.age_group,
      p_starts_at: input.starts_at,
      p_ends_at: input.ends_at,
      p_capacity: input.capacity
    }
  );

  if (error) throw error;
}

  async blockDate(date: string, reason: string): Promise<void> {
    const { data: userData, error: userError } = await this.client().auth.getUser();
    if (userError) throw userError;
    const { error } = await this.client().from('blocked_dates').insert({
      blocked_date: date,
      reason: reason || null,
      created_by: userData.user?.id ?? null
    });
    if (error) throw error;
  }

  async unblockDate(date: string): Promise<void> {
    const { error } = await this.client().from('blocked_dates').delete().eq('blocked_date', date);
    if (error) throw error;
  }

  async getPlans(): Promise<AdminPlan[]> {
    const { data, error } = await this.client().from('plan_templates')
      .select('id,name,duration_months,price').eq('is_active', true).order('duration_months');
    if (error) throw error;
    return (data ?? []) as AdminPlan[];
  }

  async updatePlanPrice(id: string, price: number): Promise<void> {
    const { error } = await this.client().from('plan_templates').update({ price }).eq('id', id);
    if (error) throw error;
  }

  async getReceiptTaxSettings(): Promise<ReceiptTaxSettings> {
    const { data, error } = await this.client().from('system_settings')
      .select('setting_value').eq('setting_key', 'receipt_tax_settings').single();
    if (error) throw error;
    const value = data.setting_value as Partial<ReceiptTaxSettings>;
    return { tax_identifier: value.tax_identifier ?? '', fiscal_mention: value.fiscal_mention ?? '' };
  }

  async saveReceiptTaxSettings(settings: ReceiptTaxSettings): Promise<void> {
    const { data: userData, error: userError } = await this.client().auth.getUser();
    if (userError) throw userError;
    const { error } = await this.client().from('system_settings').upsert({
      setting_key: 'receipt_tax_settings', setting_value: settings, updated_by: userData.user?.id ?? null
    });
    if (error) throw error;
  }

  async getEnrollments(): Promise<AdminEnrollment[]> {
    const [enrollments, balances] = await Promise.all([
      this.fetchAll<AdminEnrollment>((from, to) => this.client()
        .from('enrollments')
        .select('id,enrollment_number,parent_name,child_name,phone,address,child_age,plan_id,enrollment_date,start_date,end_date,total_amount,payment_method,next_due_date,renewed_from_id,last_contact_date,next_promise_date,internal_notes,plan:plan_templates(name,duration_months,price)')
        .order('enrollment_date', { ascending: false }).range(from, to)),
      this.fetchAll<Pick<AdminEnrollment, 'id' | 'total_paid' | 'remaining_amount' | 'last_payment_at' | 'financial_status'>>((from, to) => this.client()
        .from('enrollment_balances').select('id,total_paid,remaining_amount,last_payment_at,financial_status').range(from, to))
    ]);
    const balanceById = new Map(balances.map((balance) => [balance.id, balance]));
    return enrollments.map((enrollment) => ({
      ...enrollment,
      total_paid: balanceById.get(enrollment.id)?.total_paid ?? 0,
      remaining_amount: balanceById.get(enrollment.id)?.remaining_amount ?? enrollment.total_amount,
      last_payment_at: balanceById.get(enrollment.id)?.last_payment_at ?? null,
      financial_status: balanceById.get(enrollment.id)?.financial_status ?? 'À venir'
    })) as AdminEnrollment[];
  }

  async createEnrollment(input: {
    parentName: string; childName: string; phone: string; address: string; childAge: number | null;
    planId: string; enrollmentDate: string; startDate: string; endDate: string; totalAmount: number;
    firstPayment: number; paymentMethod: string | null; accountId: string | null; renewedFromId: string | null; requestId?: string;
  }): Promise<{ enrollment_id: string; enrollment_number: string; remaining_balance: number; payment_id: string | null; receipt_id: string | null; receipt_number: string | null }> {
    const { data, error } = await this.client().rpc('create_enrollment_with_payment', {
      p_creation_request_id: input.requestId ?? crypto.randomUUID(), p_parent_name: input.parentName, p_child_name: input.childName,
      p_phone: input.phone, p_address: input.address || null, p_child_age: input.childAge, p_plan_id: input.planId,
      p_enrollment_date: input.enrollmentDate, p_start_date: input.startDate, p_end_date: input.endDate,
      p_total_amount: input.totalAmount, p_first_payment: input.firstPayment, p_payment_method: input.paymentMethod,
      p_account_id: input.accountId, p_renewed_from_id: input.renewedFromId
    });
    if (error) throw error;
    const result = Array.isArray(data) ? data[0] : data;
    if (!result?.enrollment_id) throw new Error('La création n’a pas retourné de numéro d’inscription.');
    return result as { enrollment_id: string; enrollment_number: string; remaining_balance: number; payment_id: string | null; receipt_id: string | null; receipt_number: string | null };
  }

  async updateEnrollment(id: string, input: Partial<Pick<AdminEnrollment, 'parent_name' | 'child_name' | 'phone' | 'address' | 'child_age' | 'plan_id' | 'enrollment_date' | 'start_date' | 'end_date' | 'total_amount' | 'payment_method' | 'next_due_date' | 'last_contact_date' | 'next_promise_date' | 'internal_notes'>>): Promise<void> {
    const { error } = await this.client().from('enrollments').update(input).eq('id', id);
    if (error) throw error;
  }

  async getPayments(enrollmentId: string): Promise<AdminPayment[]> {
    const { data, error } = await this.client().from('payments')
      .select('id,payment_number,enrollment_id,amount,payment_method,account_id,paid_at,entry_kind,reversed_payment_id,notes')
      .eq('enrollment_id', enrollmentId).order('paid_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as AdminPayment[];
  }

  async addPayment(enrollmentId: string, amount: number, paymentMethod: string, accountId: string, requestId: string = crypto.randomUUID()): Promise<{ payment_id: string; receipt_id: string; receipt_number: string; remaining_balance: number }> {
    const { data, error } = await this.client().rpc('record_enrollment_payment', {
      p_enrollment_id: enrollmentId, p_amount: amount, p_payment_method: paymentMethod,
      p_account_id: accountId, p_request_id: requestId
    });
    if (error) throw error;
    const result = Array.isArray(data) ? data[0] : data;
    if (!result?.receipt_id) throw new Error('Le versement ne contient pas de reçu retourné.');
    return result as { payment_id: string; receipt_id: string; receipt_number: string; remaining_balance: number };
  }

  async reversePayment(paymentId: string, reason: string): Promise<string> {
    const { data, error } = await this.client().rpc('reverse_enrollment_payment', { p_payment_id: paymentId, p_reason: reason });
    if (error) throw error;
    return data as string;
  }

  async getReceipts(enrollmentId: string): Promise<AdminReceipt[]> {
    const { data, error } = await this.client().from('receipts')
.select(`
  id,
  receipt_number,
  enrollment_id,
  payment_id,
  issued_at,
  parent_name,
  child_name,
  plan_name,
  enrollment_date,
  start_date,
  end_date,
  payment_amount,
  cumulative_paid,
  remaining_balance,
  enrollment_total_amount,
  payment_method,
  description,
  correction_of,
  tax_identifier,
  fiscal_mention
`)      .eq('enrollment_id', enrollmentId).order('issued_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as AdminReceipt[];
  }

  async getReceiptByPayment(paymentId: string): Promise<AdminReceipt> {
    const { data, error } = await this.client().from('receipts')
.select(`
  id,
  receipt_number,
  enrollment_id,
  payment_id,
  issued_at,
  parent_name,
  child_name,
  plan_name,
  enrollment_date,
  start_date,
  end_date,
  payment_amount,
  cumulative_paid,
  remaining_balance,
  enrollment_total_amount,
  payment_method,
  description,
  correction_of,
  tax_identifier,
  fiscal_mention
`)      .eq('payment_id', paymentId).single();
    if (error) throw error;
    return data as AdminReceipt;
  }

  async getAccounts(): Promise<AdminAccount[]> {
    const { data, error } = await this.client().from('financial_accounts')
      .select('id,name,account_type,opening_balance').eq('is_active', true).order('name');
    if (error) throw error;
    return (data ?? []) as AdminAccount[];
  }

  async getExpenses(): Promise<AdminExpense[]> {
    return this.fetchAll<AdminExpense>((from, to) => this.client().from('expenses')
      .select('id,expense_date,category_id,description,amount,payment_method,supplier,attachment_path,account_id,is_paid,category:expense_categories(name)')
      .order('expense_date', { ascending: false }).range(from, to));
  }

  async addExpense(input: ExpenseInput): Promise<void> {
    const { error } = await this.client().from('expenses').insert({
      expense_date: input.expenseDate, category_id: input.categoryId, description: input.description,
      amount: input.amount, payment_method: input.paymentMethod, supplier: input.supplier || null,
      attachment_path: input.attachmentPath || null, account_id: input.accountId, is_paid: input.isPaid
    });
    if (error) throw error;
  }

  async updateExpense(id: string, input: Partial<ExpenseInput>): Promise<void> {
    const update = {
      ...(input.expenseDate !== undefined ? { expense_date: input.expenseDate } : {}),
      ...(input.categoryId !== undefined ? { category_id: input.categoryId } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.amount !== undefined ? { amount: input.amount } : {}),
      ...(input.paymentMethod !== undefined ? { payment_method: input.paymentMethod } : {}),
      ...(input.supplier !== undefined ? { supplier: input.supplier || null } : {}),
      ...(input.attachmentPath !== undefined ? { attachment_path: input.attachmentPath || null } : {}),
      ...(input.accountId !== undefined ? { account_id: input.accountId } : {}),
      ...(input.isPaid !== undefined ? { is_paid: input.isPaid } : {})
    };
    const { error } = await this.client().from('expenses').update(update).eq('id', id);
    if (error) throw error;
  }

  async getExpenseCategories(): Promise<{ id: string; name: string }[]> {
    const { data, error } = await this.client().from('expense_categories')
      .select('id,name').eq('is_active', true).order('name');
    if (error) throw error;
    return (data ?? []) as { id: string; name: string }[];
  }

  async addExpenseCategory(name: string): Promise<void> {
    const { error } = await this.client().from('expense_categories').insert({ name: name.trim() });
    if (error) throw error;
  }

  async getCashMovements(): Promise<AdminCashMovement[]> {
    return this.fetchAll<AdminCashMovement>((from, to) => this.client().from('cash_movements')
      .select('id,account_id,direction,movement_kind,amount,movement_date,description,payment_method,reference,source_type,source_id')
      .order('movement_date', { ascending: false }).range(from, to));
  }

  async getAccountBalances(): Promise<AccountBalance[]> {
    const { data, error } = await this.client().from('cash_account_balances')
      .select('id,name,account_type,opening_balance,movement_balance,current_balance').order('name');
    if (error) throw error;
    return (data ?? []) as AccountBalance[];
  }

  async addManualRevenue(input: ManualRevenueInput): Promise<void> {
    const { error } = await this.client().rpc('record_manual_revenue', {
      p_request_id: input.requestId ?? crypto.randomUUID(), p_amount: input.amount, p_description: input.description,
      p_payment_method: input.paymentMethod, p_account_id: input.accountId,
      p_reference: input.reference || null, p_movement_date: input.movementDate || null
    });
    if (error) throw error;
  }

  async addCashTransfer(input: { sourceId: string; destinationId: string; amount: number; description: string; date: string; requestId?: string }): Promise<void> {
    const { error } = await this.client().rpc('record_cash_transfer', {
      p_request_id: input.requestId ?? crypto.randomUUID(), p_source_account_id: input.sourceId,
      p_destination_account_id: input.destinationId, p_amount: input.amount,
      p_description: input.description, p_transfer_date: input.date
    });
    if (error) throw error;
  }

  async getMonthlyReport(): Promise<{ month: string; revenue: number; paid_expenses: number; net_cash_movement: number }[]> {
    const { data, error } = await this.client().from('finance_monthly_summary').select('*').order('month');
    if (error) throw error;
    return (data ?? []) as { month: string; revenue: number; paid_expenses: number; net_cash_movement: number }[];
  }

  async getExpenseReport(): Promise<{ category_id: string; category: string; paid_amount: number; paid_count: number }[]> {
    const { data, error } = await this.client().from('expenses_by_category').select('*').order('category');
    if (error) throw error;
    return (data ?? []) as { category_id: string; category: string; paid_amount: number; paid_count: number }[];
  }

  async getDashboardData(months = 12): Promise<DashboardData> {
    const { data, error } = await this.client().rpc('get_dashboard_data', { p_months: months });
    if (error) throw error;
    return data as DashboardData;
  }

  async getManagedUsers(): Promise<ManagedUser[]> {
    const [profiles, permissions] = await Promise.all([
      this.fetchAll<Omit<ManagedUser, 'permissions'>>((from, to) => this.client().from('profiles')
        .select('id,email,full_name,role_name,is_active,created_at').order('full_name').range(from, to)),
      this.fetchAll<PermissionGrant & { user_id: string }>((from, to) => this.client().from('user_permissions')
        .select('user_id,module_key,can_view,can_create,can_update,can_delete,can_export').range(from, to))
    ]);
    const byUser = new Map<string, PermissionGrant[]>();
    for (const permission of permissions) byUser.set(permission.user_id, [...(byUser.get(permission.user_id) ?? []), permission]);
    return profiles.map((profile) => ({ ...profile, permissions: byUser.get(profile.id) ?? [] })) as ManagedUser[];
  }

  async updateManagedUser(id: string, input: Pick<ManagedUser, 'full_name' | 'role_name' | 'is_active'>): Promise<void> {
    const { error } = await this.client().from('profiles').update(input).eq('id', id);
    if (error) throw error;
  }

  async replaceUserPermissions(userId: string, permissions: PermissionGrant[]): Promise<void> {
    const { error } = await this.client().rpc('replace_user_permissions', { p_user_id: userId, p_permissions: permissions });
    if (error) throw error;
  }

  async saveManagedUser(userId: string, input: Pick<ManagedUser, 'full_name' | 'role_name' | 'is_active'>, permissions: PermissionGrant[]): Promise<void> {
    const { error } = await this.client().rpc('update_managed_user', {
      p_user_id: userId, p_full_name: input.full_name, p_role_name: input.role_name,
      p_is_active: input.is_active, p_permissions: permissions
    });
    if (error) throw error;
  }

  async createManagedUser(email: string, fullName: string, password: string, permissions: PermissionGrant[]): Promise<void> {
    const { error } = await this.client().functions.invoke('admin-user-management', { body: { email, fullName, password, permissions } });
    if (error) {
      if (error.context instanceof Response) {
        const details = await error.context.clone().json().catch(() => null) as { error?: string } | null;
        throw new Error(details?.error ?? error.message);
      }
      throw error;
    }
  }
async deleteManagedUser(userId: string): Promise<void> {
  const { error } = await this.client().functions.invoke(
    'admin-user-management',
    {
      body: {
        action: 'delete',
        userId
      }
    }
  );

  if (error) {
    if (error.context instanceof Response) {
      const details = await error.context.clone().json().catch(() => null) as
        { error?: string } | null;

      throw new Error(details?.error ?? error.message);
    }

    throw error;
  }
}
  async resetManagedUserAccess(email: string, redirectTo: string): Promise<void> {
    const { error } = await this.client().auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  }

  async getAuditLogs(filters: { from?: string; to?: string; action?: string; entity?: string } = {}): Promise<AdminAuditLog[]> {
    let query = this.client().from('audit_logs')
      .select('id,actor_id,action,entity_table,entity_id,before_data,after_data,created_at,actor:profiles(full_name,email)')
      .order('created_at', { ascending: false }).limit(5000);
    if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00`);
    if (filters.to) query = query.lt('created_at', `${filters.to}T23:59:59.999`);
    if (filters.action) query = query.eq('action', filters.action);
    if (filters.entity) query = query.eq('entity_table', filters.entity);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as unknown as AdminAuditLog[];
  }

  private client(): SupabaseClient {
    return this.supabase.requireClient();
  }

  private bookingKey(booking: AdminBooking): string {
    return `${booking.slot_id}:${booking.module_id}:${booking.session_date}`;
  }

  private async fetchAll<T>(queryPage: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>): Promise<T[]> {
    const result: T[] = [];
    for (let from = 0; ; from += this.pageSize) {
      const { data, error } = await queryPage(from, from + this.pageSize - 1);
      if (error) throw new Error(error.message);
      const batch = (data ?? []) as T[];
      result.push(...batch);
      if (batch.length < this.pageSize) return result;
    }
  }
}