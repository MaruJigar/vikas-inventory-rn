export type PermissionAction = 'view' | 'create' | 'update' | 'delete';

export interface AdminModuleDefinition {
  key: string;
  label: string;
  path: string;
  icon: string;
  order: number;
  actions: readonly PermissionAction[];
}

export const DEFAULT_MODULE_ACTIONS: readonly PermissionAction[] = [
  'view',
  'create',
  'update',
  'delete',
];

/**
 * Single Source of Truth for Admin Panel modules & RBAC permissions.
 * Adding an entry here automatically creates `<key>:<action>` rows in `permissions`
 * on startup (`onModuleInit`) & seed, and grants them to `SUPER_ADMIN`.
 */
export const ADMIN_MODULES: readonly AdminModuleDefinition[] = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard', order: 1, actions: ['view'] },
  { key: 'approvals', label: 'Approvals', path: '/approvals', icon: 'CheckSquare', order: 2, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'manufacturers', label: 'Manufacturers', path: '/manufacturers', icon: 'Factory', order: 3, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'catalogues', label: 'Catalogues', path: '/catalogues', icon: 'BookOpen', order: 4, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'distributors', label: 'Distributors', path: '/distributors', icon: 'Truck', order: 5, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'salesmen', label: 'Salesmen', path: '/salesmen', icon: 'Users', order: 6, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'products', label: 'Products', path: '/products', icon: 'Package', order: 7, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'product_categories', label: 'Product Categories', path: '/product-categories', icon: 'Layers', order: 8, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'shops', label: 'Shops', path: '/shops', icon: 'Store', order: 9, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'visits', label: 'Visits', path: '/visits', icon: 'Footprints', order: 10, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'orders', label: 'Orders', path: '/orders', icon: 'ShoppingCart', order: 11, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'order_statuses', label: 'Order Statuses', path: '/order-statuses', icon: 'ListOrdered', order: 12, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'attendance', label: 'Attendance', path: '/working-days', icon: 'CalendarDays', order: 13, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'inventory', label: 'Inventory', path: '/inventory', icon: 'Boxes', order: 14, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'backorders', label: 'Backorders', path: '/backorders', icon: 'RotateCcw', order: 15, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'analytics', label: 'Reports & Analytics', path: '/analytics', icon: 'BarChart', order: 16, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'audit_logs', label: 'Audit Logs', path: '/audit-logs', icon: 'ShieldAlert', order: 17, actions: DEFAULT_MODULE_ACTIONS },
  { key: 'rbac', label: 'Admin Access', path: '/admin-access', icon: 'ShieldCheck', order: 18, actions: DEFAULT_MODULE_ACTIONS },
];

export const SYSTEM_ROLES = [
  { name: 'SUPER_ADMIN', description: 'Full unrestricted system administrator', is_system: true },
  { name: 'MANUFACTURER_ADMIN', description: 'Manufacturer organization administrator', is_system: true },
  { name: 'DISTRIBUTOR_ADMIN', description: 'Distributor organization administrator', is_system: true },
  { name: 'SALESMAN', description: 'Field salesman mobile user', is_system: true },
] as const;

export function buildModulePermissionDefinitions(
  modules: readonly AdminModuleDefinition[] = ADMIN_MODULES,
): Array<{ key: string; description: string; module: string; action: PermissionAction }> {
  const defs: Array<{ key: string; description: string; module: string; action: PermissionAction }> = [];
  for (const mod of modules) {
    for (const action of mod.actions) {
      defs.push({
        key: `${mod.key}:${action}`,
        description: `${action.charAt(0).toUpperCase() + action.slice(1)} ${mod.label}`,
        module: mod.key,
        action,
      });
    }
  }
  return defs;
}

/**
 * Default permission grants for non-SUPER_ADMIN system roles matching existing
 * business access rules (applied idempotently only when a role has zero existing grants
 * or during initial seeding).
 */
export const DEFAULT_ROLE_PERMISSION_KEYS: Record<string, string[]> = {
  MANUFACTURER_ADMIN: [
    'dashboard:view',
    'approvals:view', 'approvals:update',
    'catalogues:view', 'catalogues:create', 'catalogues:update', 'catalogues:delete',
    'distributors:view', 'distributors:create', 'distributors:update', 'distributors:delete',
    'salesmen:view',
    'products:view', 'products:create', 'products:update', 'products:delete',
    'product_categories:view', 'product_categories:create', 'product_categories:update', 'product_categories:delete',
    'shops:view',
    'visits:view',
    'orders:view', 'orders:update',
    'order_statuses:view', 'order_statuses:create', 'order_statuses:update', 'order_statuses:delete',
    'attendance:view',
    'inventory:view', 'inventory:update',
    'backorders:view',
    'analytics:view',
  ],
  DISTRIBUTOR_ADMIN: [
    'dashboard:view',
    'approvals:view', 'approvals:update',
    'catalogues:view',
    'salesmen:view', 'salesmen:create', 'salesmen:update', 'salesmen:delete',
    'products:view', 'products:create', 'products:update', 'products:delete',
    'product_categories:view', 'product_categories:create',
    'shops:view', 'shops:create', 'shops:update', 'shops:delete',
    'visits:view', 'visits:create', 'visits:update',
    'orders:view', 'orders:create', 'orders:update',
    'order_statuses:view',
    'attendance:view', 'attendance:create', 'attendance:update', 'attendance:delete',
    'inventory:view', 'inventory:create', 'inventory:update',
    'backorders:view', 'backorders:update',
    'analytics:view',
  ],
  SALESMAN: [
    'products:view',
    'product_categories:view',
    'catalogues:view',
    'shops:view', 'shops:create', 'shops:update',
    'visits:view', 'visits:create', 'visits:update',
    'orders:view', 'orders:create', 'orders:update',
    'order_statuses:view',
    'attendance:view', 'attendance:create', 'attendance:update',
    'inventory:view',
  ],
};
