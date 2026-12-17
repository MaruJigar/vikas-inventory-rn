export const ROUTES = {
  DASHBOARD: '/dashboard',
  APPROVALS: '/approvals',
  MANUFACTURERS: '/manufacturers',
  CATALOGUES: '/catalogues',
  DISTRIBUTORS: '/distributors',
  SALESMEN: '/salesmen',
  PRODUCTS: '/products',
  PRODUCT_CATEGORIES: '/product-categories',
  SHOPS: '/shops',
  VISITS: '/visits',
  WORKING_DAYS: '/working-days',
  ORDERS: '/orders',
  ORDER_STATUSES: '/order-statuses',
  INVENTORY: '/inventory',
  BACKORDERS: '/backorders',
  FULFILLMENT: '/fulfillment',
  NOTIFICATIONS: '/notifications',
  ANALYTICS: '/analytics',
  AUDIT_LOGS: '/audit-logs',
  ADMIN_ACCESS: '/admin-access',
  SETTINGS: '/settings',
  LOGIN: '/login',
} as const;

export type RouteKey = keyof typeof ROUTES;
export type AppRoute = typeof ROUTES[RouteKey];
