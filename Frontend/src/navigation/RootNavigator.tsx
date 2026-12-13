import React from 'react';
import { Platform } from 'react-native';

import { Spinner } from '@/components';
import { useAuthStore } from '@/store/useAuthStore';
import { useMe } from '@/features/auth/hooks';
import { AuthNavigator } from '@/navigation/AuthNavigator';
import { MainNavigator } from '@/navigation/MainNavigator';
import { WaitingApprovalScreen } from '@/features/auth/screens/WaitingApprovalScreen';

function isWebRecoveryPath(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const path = window.location.pathname;
  return (
    path.startsWith('/reset-password') || path.startsWith('/forgot-password')
  );
}

export function RootNavigator() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const onWebRecovery = isWebRecoveryPath();

  // On cold start the token is restored but the user isn't — fetch it once.
  const needsUser = status === 'authenticated' && !user && !onWebRecovery;
  useMe(needsUser);

  if (onWebRecovery) return <AuthNavigator />;
  if (status === 'loading') return <Spinner />;
  if (status === 'unauthenticated') return <AuthNavigator />;
  if (needsUser) return <Spinner />;

  return user?.approval_status === 'APPROVED' ? (
    <MainNavigator />
  ) : (
    <WaitingApprovalScreen />
  );
}
