import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';

import { Screen, Button } from '@/components';
import { colors, spacing, typography } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import type { AuthScreenProps } from '@/navigation/types';

export function ResetPasswordSuccessScreen({
  navigation,
}: AuthScreenProps<'ResetPasswordSuccess'>) {
  const { t } = useTranslation();

  useEffect(() => {
    if (useAuthStore.getState().status === 'authenticated') {
      void useAuthStore.getState().logout();
    }
  }, []);

  return (
    <Screen>
      <View style={styles.body}>
        <Ionicons
          name="checkmark-circle-outline"
          size={52}
          color={colors.success}
        />
        <Text style={[typography.h1, styles.title]}>
          {t('auth.resetSuccess.title')}
        </Text>
        <Text style={styles.message}>{t('auth.resetSuccess.message')}</Text>
      </View>

      <Button
        label={t('auth.resetSuccess.returnToLogin')}
        onPress={() => navigation.replace('Login')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    marginTop: spacing.xl * 2,
    marginBottom: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  title: { textAlign: 'center' },
  message: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
