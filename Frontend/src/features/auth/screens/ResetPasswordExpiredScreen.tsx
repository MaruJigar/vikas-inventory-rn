import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';

import { Screen, Button } from '@/components';
import { colors, spacing, typography } from '@/theme';
import type { AuthScreenProps } from '@/navigation/types';

export function ResetPasswordExpiredScreen({
  navigation,
}: AuthScreenProps<'ResetPasswordExpired'>) {
  const { t } = useTranslation();

  return (
    <Screen>
      <View style={styles.body}>
        <Ionicons
          name="alert-circle-outline"
          size={52}
          color={colors.danger}
        />
        <Text style={[typography.h1, styles.title]}>
          {t('auth.resetExpired.title')}
        </Text>
        <Text style={styles.message}>{t('auth.resetExpired.message')}</Text>
      </View>

      <Button
        label={t('auth.resetExpired.requestNew')}
        onPress={() => navigation.navigate('ForgotPassword')}
      />

      <Pressable
        onPress={() => navigation.navigate('Login')}
        style={styles.back}
      >
        <Text style={styles.link}>{t('auth.resetExpired.backToLogin')}</Text>
      </Pressable>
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
  back: { alignSelf: 'center', marginTop: spacing.xl },
  link: { ...typography.body, color: colors.primary },
});
