import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { NavigationContainer, type LinkingOptions } from '@react-navigation/native';

import '@/i18n'; // initialise i18next (side effect)
import { queryClient } from '@/lib/queryClient';
import { ErrorBoundary, ToastHost } from '@/components';
import { RootNavigator } from '@/navigation/RootNavigator';
import type { AuthStackParamList } from '@/navigation/types';
import { useAuthStore } from '@/store/useAuthStore';
import { useLanguageStore } from '@/store/useLanguageStore';
import { useVisitStore } from '@/store/useVisitStore';

const linking: LinkingOptions<AuthStackParamList> = {
  prefixes: ['https://app.avchousehold.com', 'https://avchousehold.com'],
  config: {
    screens: {
      Login: 'login',
      RegisterDistributor: 'register-distributor',
      ForgotPassword: 'forgot-password',
      ResetPassword: 'reset-password',
      ResetPasswordExpired: 'reset-password/expired',
      ResetPasswordSuccess: 'reset-password/success',
      Catalogues: 'catalogues',
    },
  },
};

export default function App() {
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const hydrateLanguage = useLanguageStore((s) => s.hydrate);
  const hydrateVisit = useVisitStore((s) => s.hydrate);

  useEffect(() => {
    void hydrateLanguage();
    void hydrateAuth();
    void hydrateVisit();
  }, [hydrateAuth, hydrateLanguage, hydrateVisit]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ErrorBoundary>
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <NavigationContainer linking={linking}>
              <StatusBar style="dark" />
              <RootNavigator />
              {/* Outside the navigator so toasts survive screen transitions. */}
              <ToastHost />
            </NavigationContainer>
          </QueryClientProvider>
        </SafeAreaProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
