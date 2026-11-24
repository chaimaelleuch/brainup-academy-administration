import { hasModulePermission, PermissionProfile } from './permission-check';

const assistant: PermissionProfile = {
  role_name: 'Assistant', is_active: true,
  permissions: [{ module_key: 'bookings', can_view: true, can_create: false, can_update: true, can_delete: false, can_export: true }]
};

describe('module permissions', () => {
  it('grants the principal every action while active', () => {
    const principal: PermissionProfile = { role_name: 'Administrateur principal', is_active: true, permissions: [] };
    for (const action of ['view', 'create', 'update', 'delete', 'export'] as const) {
      expect(hasModulePermission(principal, 'accounting', action)).toBeTrue();
    }
  });

  it('denies every action to an inactive profile, including the principal', () => {
    const inactive = { role_name: 'Administrateur principal', is_active: false, permissions: [] };
    expect(hasModulePermission(inactive, 'users', 'view')).toBeFalse();
  });

  it('checks each action independently for assistants', () => {
    expect(hasModulePermission(assistant, 'bookings', 'view')).toBeTrue();
    expect(hasModulePermission(assistant, 'bookings', 'update')).toBeTrue();
    expect(hasModulePermission(assistant, 'bookings', 'create')).toBeFalse();
    expect(hasModulePermission(assistant, 'bookings', 'delete')).toBeFalse();
    expect(hasModulePermission(assistant, 'bookings', 'export')).toBeTrue();
    expect(hasModulePermission(assistant, 'accounting', 'view')).toBeFalse();
  });
});
