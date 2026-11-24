import { inject, Injectable } from '@angular/core';
import { SupabaseClientService } from '../core/supabase-client.service';

export interface AdminProfile {
	id: string;
	full_name: string;
	role_name: string;
	is_active: boolean;
	permissions: { module_key: string; can_view: boolean; can_create: boolean; can_update: boolean; can_delete: boolean; can_export: boolean }[];
}

@Injectable({ providedIn: 'root' })
export class SupabaseAuthService {
	private readonly supabase = inject(SupabaseClientService);

	get configured(): boolean {
		return this.supabase.configured;
	}

	async signIn(email: string, password: string): Promise<void> {
		const { error } = await this.supabase.requireClient().auth.signInWithPassword({ email, password });
		if (error) throw error;
	}

	async getProfile(): Promise<AdminProfile | null> {
		const client = this.supabase.client;
		if (!client) return null;

		const { data: sessionData, error: sessionError } = await client.auth.getSession();
		if (sessionError) throw sessionError;
		const userId = sessionData.session?.user.id;
		if (!userId) return null;

		const { data, error } = await client
			.from('profiles')
			.select('id, full_name, role_name, is_active')
			.eq('id', userId)
			.maybeSingle();
		if (error) throw error;
		if (!data) return null;

		const profile = data as Omit<AdminProfile, 'permissions'>;
		if (profile.role_name.trim().toLocaleLowerCase('fr') === 'administrateur principal') {
			return { ...profile, permissions: [] };
		}

		const { data: permissions, error: permissionsError } = await client
			.from('user_permissions')
			.select('module_key,can_view,can_create,can_update,can_delete,can_export')
			.eq('user_id', userId);
		if (permissionsError) throw permissionsError;
		return { ...profile, permissions: permissions ?? [] };
	}

	async signOut(): Promise<void> {
		const client = this.supabase.client;
		if (!client) return;
		const { error } = await client.auth.signOut();
		if (error) throw error;
	}
}
