import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseAuthService } from './supabase-auth.service';

export const adminGuard: CanActivateFn = async () => {
  const auth = inject(SupabaseAuthService);
  const router = inject(Router);
  try {
    const profile = await auth.getProfile();
    return profile?.is_active ? true : router.parseUrl('/admin');
  } catch {
    return router.parseUrl('/admin');
  }
};