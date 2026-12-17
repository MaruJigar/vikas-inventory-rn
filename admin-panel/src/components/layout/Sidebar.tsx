'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { ADMIN_MODULES, AdminModuleEntry } from '@/config/moduleRegistry';
import { canPerform } from '@/lib/auth/guards';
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
  ShieldCheck,
  BarChart,
  Layers,
  ListOrdered,
  Footprints,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const SIDEBAR_STORAGE_KEY = 'admin_sidebar_collapsed';

const MODULE_ICONS: Record<AdminModuleEntry['icon'], React.ElementType> = {
  LayoutDashboard,
  CheckSquare,
  Factory,
  BookOpen,
  Truck,
  Users,
  Package,
  Layers,
  Store,
  Footprints,
  ShoppingCart,
  ListOrdered,
  CalendarDays,
  Boxes,
  RotateCcw,
  BarChart,
  ShieldAlert,
  ShieldCheck,
};

export function Sidebar() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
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

  // Single-source-of-truth navigation driven dynamically by ADMIN_MODULES + DB permissions
  const visibleModules =
    mounted && user
      ? ADMIN_MODULES.filter((mod) => canPerform(user, mod.key, 'view'))
      : [];

  return (
    <aside
      className={cn(
        'bg-sidebar text-sidebar-foreground h-full flex flex-col border-r border-sidebar-border transition-[width] duration-150 shrink-0',
        collapsed ? 'w-[60px]' : 'w-[220px]',
      )}
    >
      <div
        className={cn(
          'h-12 flex items-center border-b border-sidebar-border px-3 shrink-0',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        {!collapsed && (
          <span className="font-semibold text-sm tracking-tight text-sidebar-foreground truncate">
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
                className="p-1.5 rounded-md text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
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
          {visibleModules.map((mod) => {
            const isActive =
              pathname === mod.path || pathname.startsWith(`${mod.path}/`);
            const Icon = MODULE_ICONS[mod.icon] || LayoutDashboard;
            const linkEl = (
              <Link
                href={mod.path}
                title={mod.label}
                className={cn(
                  'flex items-center rounded-md text-xs font-medium transition-colors h-8',
                  collapsed ? 'justify-center px-0' : 'px-2.5 gap-2.5',
                  isActive
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{mod.label}</span>}
              </Link>
            );

            return (
              <li key={mod.key}>
                {collapsed ? (
                  <Tooltip>
                    <TooltipTrigger render={linkEl} />
                    <TooltipContent side="right">{mod.label}</TooltipContent>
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
