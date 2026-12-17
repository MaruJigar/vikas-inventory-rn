import { Role } from '@/config/permissions';
import type { PermissionAction } from '@/config/moduleRegistry';
import type { User } from '@/store/useAuthStore';

/**
 * Validates if the user's role exists within the allowed roles array.
 */
export function hasRole(userRole: string | undefined, allowedRoles: readonly Role[]): boolean {
  if (!userRole) return false;
  return allowedRoles.includes(userRole as Role);
}

/**
 * Checks whether the current user holds a specific `<module>:<action>` permission key.
 * SUPER_ADMIN implicitly has full access.
 */
export function hasPermission(user: User | null | undefined, permissionKey: string): boolean {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN' || user.roles?.includes('SUPER_ADMIN')) {
    return true;
  }
  return Array.isArray(user.permissions) && user.permissions.includes(permissionKey);
}

/**
 * Convenience wrapper checking `<module>:<action>` against resolved dynamic permissions.
 */
export function canPerform(
  user: User | null | undefined,
  moduleKey: string,
  action: PermissionAction,
): boolean {
  return hasPermission(user, `${moduleKey}:${action}`);
}

/**
 * Utility to determine if a route can be accessed based on the user's role.
 */
export function canAccessRoute(userRole: string | undefined, routeRoles: readonly Role[]): boolean {
  return hasRole(userRole, routeRoles);
}

/**
 * Utility to determine if a menu item should be rendered based on the user's role.
 */
export function canAccessMenu(userRole: string | undefined, menuRoles: readonly Role[]): boolean {
  return hasRole(userRole, menuRoles);
}
