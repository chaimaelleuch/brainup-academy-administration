import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseClientService {
  readonly client: SupabaseClient | null = environment.supabaseUrl && environment.supabaseAnonKey
    ? createClient(environment.supabaseUrl, environment.supabaseAnonKey)
    : null;

  get configured(): boolean {
    return this.client !== null;
  }

  requireClient(): SupabaseClient {
    if (!this.client) {
      throw new Error('Le service Supabase n’est pas encore configuré.');
    }
    return this.client;
  }
}