export type PermissionAction = 'view' | 'create' | 'update' | 'delete';

export interface AdminModuleEntry {
  key: string;
  label: string;
  path: string;
  icon:
    | 'LayoutDashboard'
    | 'CheckSquare'
    | 'Factory'
    | 'BookOpen'
    | 'Truck'
    | 'Users'
    | 'Package'
    | 'Layers'
    | 'Store'
    | 'Footprints'
    | 'ShoppingCart'
    | 'ListOrdered'
    | 'CalendarDays'
    | 'Boxes'
    | 'RotateCcw'
    | 'BarChart'
    | 'ShieldAlert'
    | 'ShieldCheck';
  actions: readonly PermissionAction[];
}

export const ALL_MODULE_ACTIONS: readonly PermissionAction[] = [
  'view',
  'create',
  'update',
  'delete',
];

/**
 * Single Source of Truth for Admin Panel modules.
 * Adding an entry here automatically renders its sidebar link, route guard key,
 * and matrix row in `/admin-access`.
 */
export const ADMIN_MODULES: readonly AdminModuleEntry[] = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard', actions: ['view'] },
  { key: 'approvals', label: 'Approvals', path: '/approvals', icon: 'CheckSquare', actions: ALL_MODULE_ACTIONS },
  { key: 'manufacturers', label: 'Manufacturers', path: '/manufacturers', icon: 'Factory', actions: ALL_MODULE_ACTIONS },
  { key: 'catalogues', label: 'Catalogues', path: '/catalogues', icon: 'BookOpen', actions: ALL_MODULE_ACTIONS },
  { key: 'distributors', label: 'Distributors', path: '/distributors', icon: 'Truck', actions: ALL_MODULE_ACTIONS },
  { key: 'salesmen', label: 'Salesmen', path: '/salesmen', icon: 'Users', actions: ALL_MODULE_ACTIONS },
  { key: 'products', label: 'Products', path: '/products', icon: 'Package', actions: ALL_MODULE_ACTIONS },
  { key: 'product_categories', label: 'Product Categories', path: '/product-categories', icon: 'Layers', actions: ALL_MODULE_ACTIONS },
  { key: 'shops', label: 'Shops', path: '/shops', icon: 'Store', actions: ALL_MODULE_ACTIONS },
  { key: 'visits', label: 'Visits', path: '/visits', icon: 'Footprints', actions: ALL_MODULE_ACTIONS },
  { key: 'orders', label: 'Orders', path: '/orders', icon: 'ShoppingCart', actions: ALL_MODULE_ACTIONS },
  { key: 'order_statuses', label: 'Order Statuses', path: '/order-statuses', icon: 'ListOrdered', actions: ALL_MODULE_ACTIONS },
  { key: 'attendance', label: 'Attendance', path: '/working-days', icon: 'CalendarDays', actions: ALL_MODULE_ACTIONS },
  { key: 'inventory', label: 'Inventory', path: '/inventory', icon: 'Boxes', actions: ALL_MODULE_ACTIONS },
  { key: 'backorders', label: 'Backorders', path: '/backorders', icon: 'RotateCcw', actions: ALL_MODULE_ACTIONS },
  { key: 'analytics', label: 'Reports & Analytics', path: '/analytics', icon: 'BarChart', actions: ALL_MODULE_ACTIONS },
  { key: 'audit_logs', label: 'Audit Logs', path: '/audit-logs', icon: 'ShieldAlert', actions: ALL_MODULE_ACTIONS },
  { key: 'rbac', label: 'Admin Access', path: '/admin-access', icon: 'ShieldCheck', actions: ALL_MODULE_ACTIONS },
];
