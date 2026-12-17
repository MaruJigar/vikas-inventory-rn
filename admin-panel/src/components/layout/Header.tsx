'use client';

import { useAuthStore } from '@/store/useAuthStore';
import { Moon, Sun, UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import { getRoleLabel } from '@/lib/auth/rbac';
import { useTheme } from '@/hooks/useTheme';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export function Header() {
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme, mounted: themeMounted } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = themeMounted && theme === 'dark';

  return (
    <header className="h-12 bg-card border-b border-border px-4 flex items-center justify-between shrink-0">
      <div className="flex items-center">
        <h2 className="text-sm font-semibold text-foreground hidden sm:block">
          Vikas Marketing Admin
        </h2>
      </div>

      <div className="flex items-center gap-3">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="h-8 w-8"
              />
            }
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-muted-foreground" />
            )}
          </TooltipTrigger>
          <TooltipContent>
            {isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          </TooltipContent>
        </Tooltip>

        <div className="flex items-center gap-2">
          <UserCircle className="w-5 h-5 text-muted-foreground" />
          <span className="text-xs font-medium text-foreground">
            {!mounted
              ? 'Loading...'
              : user
                ? `${user.name || user.email.split('@')[0]} (${getRoleLabel(user.role)})`
                : 'Loading...'}
          </span>
        </div>

        <Button variant="outline" size="sm" className="h-8 text-xs" onClick={logout}>
          Logout
        </Button>
      </div>
    </header>
  );
}
