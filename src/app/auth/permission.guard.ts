import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { hasModulePermission, PermissionAction } from './permission-check';
import { SupabaseAuthService } from './supabase-auth.service';

export const permissionGuard: CanActivateFn = async (route) => {
  const auth = inject(SupabaseAuthService);
  const router = inject(Router);
  const permission = route.data['permission'] as { module: string; action?: string } | undefined;
  if (!permission) return true;
  try {
    const profile = await auth.getProfile();
    if (!profile?.is_active) return router.parseUrl('/admin');
    return hasModulePermission(profile, permission.module, (permission.action ?? 'view') as PermissionAction)
      ? true : router.parseUrl('/admin/dashboard');
  } catch {
    return router.parseUrl('/admin');
  }
};
