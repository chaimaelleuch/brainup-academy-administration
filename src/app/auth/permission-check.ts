export type PermissionAction = 'view' | 'create' | 'update' | 'delete' | 'export';

export interface PermissionProfile {
  role_name: string;
  is_active: boolean;
  permissions: ({ module_key: string } & Record<`can_${PermissionAction}`, boolean>)[];
}

export function hasModulePermission(profile: PermissionProfile | null, module: string, action: PermissionAction): boolean {
  if (!profile?.is_active) return false;
  if (profile.role_name.trim().toLocaleLowerCase('fr') === 'administrateur principal') return true;
  const key = `can_${action}` as const;
  return profile.permissions.some((permission) => permission.module_key === module && permission[key]);
}
