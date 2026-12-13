import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { isAxiosError } from 'axios';

import { Screen, Button, ControlledInput, Card, Spinner } from '@/components';
import { colors, radius, spacing, typography } from '@/theme';
import { getApiErrorMessage } from '@/lib/apiError';
import {
  resetPasswordSchema,
  type ResetPasswordForm,
} from '@/features/auth/schemas';
import {
  useResetPassword,
  useValidateResetToken,
} from '@/features/auth/hooks';
import type { AuthScreenProps } from '@/navigation/types';

function resolveWebQueryToken(): string | undefined {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
  const val = new URLSearchParams(window.location.search).get('token');
  return val?.trim() || undefined;
}

export function ResetPasswordScreen({
  navigation,
  route,
}: AuthScreenProps<'ResetPassword'>) {
  const { t } = useTranslation();
  const token = route.params?.token?.trim() || resolveWebQueryToken();
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: validation, isLoading: isVerifying } =
    useValidateResetToken(token);
  const resetMutation = useResetPassword();

  const { control, handleSubmit, watch } = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const passwordValue = watch('password') || '';

  const strength = useMemo(() => {
    if (!passwordValue) return null;
    if (passwordValue.trim().length < 8) {
      return {
        label: t('auth.reset.strengthShort'),
        color: colors.danger,
        width: '25%' as const,
      };
    }
    let score = 1;
    if (passwordValue.length >= 12) score += 1;
    if (/[A-Z]/.test(passwordValue) && /[a-z]/.test(passwordValue)) score += 1;
    if (/\d/.test(passwordValue) && /[^A-Za-z0-9]/.test(passwordValue)) {
      score += 1;
    }
    if (score <= 2) {
      return {
        label: t('auth.reset.strengthFair'),
        color: colors.warning,
        width: '50%' as const,
      };
    }
    if (score === 3) {
      return {
        label: t('auth.reset.strengthGood'),
        color: colors.primary,
        width: '75%' as const,
      };
    }
    return {
      label: t('auth.reset.strengthStrong'),
      color: colors.success,
      width: '100%' as const,
    };
  }, [passwordValue, t]);

  useEffect(() => {
    if (!token) {
      navigation.replace('ResetPasswordExpired');
      return;
    }
    if (!isVerifying && validation && !validation.valid) {
      navigation.replace('ResetPasswordExpired');
    }
  }, [token, isVerifying, validation, navigation]);

  const onSubmit = handleSubmit(async ({ password, confirmPassword }) => {
    if (!token) {
      navigation.replace('ResetPasswordExpired');
      return;
    }

    setServerError(null);
    try {
      await resetMutation.mutateAsync({ token, password, confirmPassword });
      navigation.replace('ResetPasswordSuccess');
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 400) {
        const msg = (err.response.data as { message?: string | string[] })
          ?.message;
        const text = Array.isArray(msg) ? msg[0] : msg;
        if (typeof text === 'string' && text.toLowerCase().includes('token')) {
          navigation.replace('ResetPasswordExpired');
          return;
        }
      }
      setServerError(getApiErrorMessage(err, t));
    }
  });

  if (!token || isVerifying || (validation && !validation.valid)) {
    return (
      <Screen>
        <View style={styles.center}>
          <Spinner />
          <Text style={styles.subtitle}>{t('auth.reset.verifying')}</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={typography.h1}>{t('auth.reset.title')}</Text>
        <Text style={styles.subtitle}>{t('auth.reset.subtitle')}</Text>
      </View>

      <ControlledInput
        control={control}
        name="password"
        label={t('auth.reset.newPassword')}
        placeholder={t('auth.reset.newPasswordPlaceholder')}
        secureTextEntry
        autoComplete="new-password"
      />

      {strength ? (
        <View style={styles.strengthBox}>
          <View style={styles.strengthTrack}>
            <View
              style={[
                styles.strengthFill,
                { width: strength.width, backgroundColor: strength.color },
              ]}
            />
          </View>
          <Text style={styles.strengthText}>
            {t('auth.reset.strengthLabel', { level: strength.label })}
          </Text>
        </View>
      ) : (
        <Text style={styles.hint}>{t('auth.reset.strengthHint')}</Text>
      )}

      <ControlledInput
        control={control}
        name="confirmPassword"
        label={t('auth.reset.confirmPassword')}
        placeholder={t('auth.reset.confirmPasswordPlaceholder')}
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={onSubmit}
        returnKeyType="done"
      />

      {serverError ? (
        <Card style={styles.notice}>
          <Text style={styles.noticeText}>{serverError}</Text>
        </Card>
      ) : null}

      <Button
        label={t('auth.reset.submit')}
        onPress={onSubmit}
        loading={resetMutation.isPending}
      />

      <Pressable
        onPress={() => navigation.navigate('Login')}
        style={styles.back}
      >
        <Text style={styles.link}>{t('auth.reset.backToLogin')}</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xl * 3,
  },
  header: { marginTop: spacing.xl, marginBottom: spacing.xl, gap: spacing.xs },
  subtitle: { ...typography.body, color: colors.textMuted },
  strengthBox: { marginTop: -spacing.xs, marginBottom: spacing.md, gap: 4 },
  strengthTrack: {
    height: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  strengthFill: { height: '100%' },
  strengthText: { ...typography.caption, color: colors.textMuted },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: -spacing.xs,
    marginBottom: spacing.md,
  },
  notice: { marginBottom: spacing.md, backgroundColor: colors.surface },
  noticeText: { ...typography.body, color: colors.danger },
  back: { alignSelf: 'center', marginTop: spacing.xl },
  link: { ...typography.body, color: colors.primary },
});
