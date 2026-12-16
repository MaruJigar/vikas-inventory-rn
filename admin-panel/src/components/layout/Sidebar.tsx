import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { PERMISSIONS, Role } from '@/config/permissions';
import { ROUTES } from '@/config/routes';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Factory,
  Truck,
  Users,
  Package,
  Store,
  ShoppingCart,
  Boxes,
  RotateCcw,
  CalendarDays,
  ShieldAlert,
  BarChart,
  Layers,
  ListOrdered,
  Footprints,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { hasRole } from '@/lib/auth/guards';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const SIDEBAR_STORAGE_KEY = 'admin_sidebar_collapsed';

type NavItem = {
  title: string;
  href: string;
  icon: React.ElementType;
  roles: readonly Role[];
};

const navItems: NavItem[] = [
  { title: 'Dashboard', href: ROUTES.DASHBOARD, icon: LayoutDashboard, roles: PERMISSIONS.DASHBOARD_VIEW },
  { title: 'Approvals', href: ROUTES.APPROVALS, icon: CheckSquare, roles: PERMISSIONS.APPROVALS_VIEW },
  { title: 'Manufacturers', href: ROUTES.MANUFACTURERS, icon: Factory, roles: PERMISSIONS.MANUFACTURERS_VIEW },
  { title: 'Catalogues', href: ROUTES.CATALOGUES, icon: BookOpen, roles: PERMISSIONS.CATALOGUES_VIEW },
  { title: 'Distributors', href: ROUTES.DISTRIBUTORS, icon: Truck, roles: PERMISSIONS.DISTRIBUTORS_VIEW },
  { title: 'Salesmen', href: ROUTES.SALESMEN, icon: Users, roles: PERMISSIONS.SALESMEN_VIEW },
  { title: 'Products', href: ROUTES.PRODUCTS, icon: Package, roles: PERMISSIONS.PRODUCTS_VIEW },
  { title: 'Product Categories', href: ROUTES.PRODUCT_CATEGORIES, icon: Layers, roles: PERMISSIONS.PRODUCT_CATEGORIES_VIEW },
  { title: 'Shops', href: ROUTES.SHOPS, icon: Store, roles: PERMISSIONS.SHOPS_VIEW },
  { title: 'Visits', href: ROUTES.VISITS, icon: Footprints, roles: PERMISSIONS.VISITS_VIEW },
  { title: 'Orders', href: ROUTES.ORDERS, icon: ShoppingCart, roles: PERMISSIONS.ORDERS_VIEW },
  { title: 'Order Statuses', href: ROUTES.ORDER_STATUSES, icon: ListOrdered, roles: PERMISSIONS.ORDER_STATUSES_VIEW },
  { title: 'Attendance', href: ROUTES.WORKING_DAYS, icon: CalendarDays, roles: PERMISSIONS.WORKING_DAYS_VIEW },
  { title: 'Inventory', href: ROUTES.INVENTORY, icon: Boxes, roles: PERMISSIONS.INVENTORY_VIEW },
  { title: 'Backorders', href: ROUTES.BACKORDERS, icon: RotateCcw, roles: PERMISSIONS.BACKORDERS_VIEW },
  { title: 'Reports & Analytics', href: ROUTES.ANALYTICS, icon: BarChart, roles: PERMISSIONS.ANALYTICS_VIEW },
  { title: 'Audit Logs', href: ROUTES.AUDIT_LOGS, icon: ShieldAlert, roles: PERMISSIONS.AUDIT_LOGS_VIEW },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === 'true') setCollapsed(true);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  // Do not default to SUPER_ADMIN to avoid leakage. If no user/role, show no items.
  const role = user?.role;

  const filteredItems = (mounted && role) ? navItems.filter(item => hasRole(role, item.roles)) : [];

  return (
    <aside
      className={cn(
        'bg-slate-900 text-white h-full flex flex-col border-r border-slate-800 transition-[width] duration-150 shrink-0',
        collapsed ? 'w-[60px]' : 'w-[220px]'
      )}
    >
      <div
        className={cn(
          'h-12 flex items-center border-b border-slate-800 px-3 shrink-0',
          collapsed ? 'justify-center' : 'justify-between'
        )}
      >
        {!collapsed && (
          <span className="font-semibold text-sm tracking-tight text-white truncate">
            Vikas Admin
          </span>
        )}
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                onClick={toggleCollapsed}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                {collapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            }
          />
          <TooltipContent side="right">
            {collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          </TooltipContent>
        </Tooltip>
      </div>
      <nav className="flex-1 overflow-y-auto py-2.5">
        <ul className="space-y-0.5 px-2">
          {filteredItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;
            const linkEl = (
              <Link
                href={item.href}
                title={item.title}
                className={cn(
                  'flex items-center rounded-md text-xs font-medium transition-colors h-8',
                  collapsed ? 'justify-center px-0' : 'px-2.5 gap-2.5',
                  isActive
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.title}</span>}
              </Link>
            );

            return (
              <li key={item.href}>
                {collapsed ? (
                  <Tooltip>
                    <TooltipTrigger render={linkEl} />
                    <TooltipContent side="right">{item.title}</TooltipContent>
                  </Tooltip>
                ) : (
                  linkEl
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
