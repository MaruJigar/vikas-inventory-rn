import { UserRole } from '@/store/useAuthStore';

export const ADMIN_ROLES: readonly UserRole[] = [
  'SUPER_ADMIN',
  'MANUFACTURER_ADMIN',
  'DISTRIBUTOR_ADMIN',
] as const;

const NON_ADMIN_ROLES = new Set(['SALESMAN', 'NONE', 'REVOKED']);

export const isAdminRole = (role?: UserRole | string | null): boolean => {
  if (!role) return false;
  return !NON_ADMIN_ROLES.has(String(role));
};

export const getRoleLabel = (role?: UserRole | string | null): string => {
  if (!role) return '';
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Super Admin';
    case 'MANUFACTURER_ADMIN':
    case 'MANUFACTURER':
      return 'Manufacturer Admin';
    case 'DISTRIBUTOR_ADMIN':
    case 'DISTRIBUTOR':
      return 'Distributor Admin';
    case 'SALESMAN':
      return 'Salesman';
    default:
      return role;
  }
};
