'use client';

import { useEffect, useRef } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAuthStore } from '@/store/useAuthStore';
import { authService } from '@/services/auth.service';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const setUser = useAuthStore((s) => s.setUser);
  const syncedRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || syncedRef.current) return;
    syncedRef.current = true;
    authService
      .me()
      .then((freshUser) => {
        if (freshUser && freshUser.id) {
          setUser(freshUser);
        }
      })
      .catch(() => {
        // 401 is handled by axios interceptor (refresh or logout redirect)
      });
  }, [isAuthenticated, setUser]);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-3 sm:p-4">
          {children}
        </main>
      </div>
    </div>
  );
}
