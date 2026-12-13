import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';

import type { AuthStackParamList } from '@/navigation/types';
import { colors } from '@/theme';
import { LoginScreen } from '@/features/auth/screens/LoginScreen';
import { ForgotPasswordScreen } from '@/features/auth/screens/ForgotPasswordScreen';
import { ResetPasswordScreen } from '@/features/auth/screens/ResetPasswordScreen';
import { ResetPasswordExpiredScreen } from '@/features/auth/screens/ResetPasswordExpiredScreen';
import { ResetPasswordSuccessScreen } from '@/features/auth/screens/ResetPasswordSuccessScreen';
import { RegisterDistributorScreen } from '@/features/auth/screens/RegisterDistributorScreen';
import { CataloguesScreen } from '@/features/catalog/screens/CataloguesScreen';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator() {
  const { t } = useTranslation();

  return (
    <Stack.Navigator
        screenOptions={{
          headerTintColor: colors.primary,
          headerStyle: { backgroundColor: colors.background },
          headerShadowVisible: false,
          headerTitleAlign: 'left',
        }}
      >
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="RegisterDistributor"
          component={RegisterDistributorScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ForgotPassword"
          component={ForgotPasswordScreen}
          options={{ headerShown: false }}
        />
      <Stack.Screen
        name="ResetPassword"
        component={ResetPasswordScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ResetPasswordExpired"
        component={ResetPasswordExpiredScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ResetPasswordSuccess"
        component={ResetPasswordSuccessScreen}
        options={{ headerShown: false }}
      />
        <Stack.Screen
          name="Catalogues"
          component={CataloguesScreen}
          options={{
            headerShown: true,
            title: t('catalogue.title'),
            headerBackTitle: t('common.back'),
          }}
        />
      </Stack.Navigator>
      );
}
