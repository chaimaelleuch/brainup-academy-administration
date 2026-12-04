import { inject, Injectable } from '@angular/core';
import { SupabaseClient } from '@supabase/supabase-js';
import { SupabaseClientService } from '../core/supabase-client.service';

export interface AcademyModule {
  id: string;
  name: string;
  weekday: number;
  sort_order: number;
}

export interface AcademySlot {
  id: string;
  weekday: number;
  age_group: 'Enfant' | 'Adolescent';
  starts_at: string;
  ends_at: string;
  capacity: number;
}
export interface AcademySlotModule {
  slot_id: string;
  module_id: string;
}
export interface AvailableSlot {
  slot_id: string;
  session_date: string;
  starts_at: string;
  ends_at: string;
  capacity: number;
  booked_count: number;
  remaining_places: number;
}

export interface ReservationResult {
  booking_id: string;
  reservation_number: string;
}

@Injectable({ providedIn: 'root' })
export class PublicAcademyDataService {
  private readonly supabase = inject(SupabaseClientService);
async getSlotModules(): Promise<AcademySlotModule[]> {
  const { data, error } = await this.requireClient()
    .from('slot_modules')
    .select('slot_id, module_id');

  if (error) throw error;

  return (data ?? []) as AcademySlotModule[];
}
  get configured(): boolean {
    return this.supabase.configured;
  }

  async getModules(): Promise<AcademyModule[]> {
    const { data, error } = await this.requireClient()
      .from('modules')
      .select('id, name, weekday, sort_order')
      .eq('is_active', true)
      .order('sort_order');
    if (error) throw error;
    return (data ?? []) as AcademyModule[];
  }

  async getSlots(): Promise<AcademySlot[]> {
    const { data, error } = await this.requireClient()
      .from('schedule_slots')
      .select('id, weekday, age_group, starts_at, ends_at, capacity')
      .eq('is_active', true)
      .order('weekday')
      .order('starts_at');
    if (error) throw error;
    return (data ?? []) as AcademySlot[];
  }

  async getAvailability(month: string, ageGroup: 'Enfant' | 'Adolescent', moduleId: string): Promise<AvailableSlot[]> {
    const { data, error } = await this.requireClient().rpc('get_booking_availability', {
      p_month: month,
      p_age_group: ageGroup,
      p_module_id: moduleId
    });
    if (error) throw error;
    return (data ?? []) as AvailableSlot[];
  }

  async reserve(input: {
    slotId: string;
    moduleId: string;
    sessionDate: string;
    childName: string;
    parentName: string;
    parentPhone: string;
    remarks: string;
  }): Promise<ReservationResult> {
    const { data, error } = await this.requireClient().rpc('reserve_session', {
      p_slot_id: input.slotId,
      p_module_id: input.moduleId,
      p_session_date: input.sessionDate,
      p_child_name: input.childName,
      p_parent_name: input.parentName,
      p_parent_phone: input.parentPhone,
      p_remarks: input.remarks || null
    });
    if (error) throw error;
    const result = Array.isArray(data) ? data[0] : data;
    if (!result?.booking_id || !result?.reservation_number) {
      throw new Error('La réservation a été envoyée, mais aucun numéro n’a été retourné.');
    }
    return result as ReservationResult;
  }

  private requireClient(): SupabaseClient {
    return this.supabase.requireClient();
  }
}