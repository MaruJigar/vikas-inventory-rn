'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import {
  ResetPasswordFormValues,
  resetPasswordSchema,
} from '@/lib/validation/auth/forgot-password.schema';
import { useResetPasswordMutation } from '@/hooks/auth/useResetPasswordMutation';
import { useValidateResetTokenQuery } from '@/hooks/auth/useValidateResetTokenQuery';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  barClass: string;
} {
  if (!password) {
    return { score: 0, label: '', barClass: 'bg-gray-200 w-0' };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.trim().length < 8) {
    return {
      score: 1,
      label: 'Too short (minimum 8 characters)',
      barClass: 'bg-red-500 w-1/4',
    };
  }
  if (score <= 2) {
    return { score: 2, label: 'Fair', barClass: 'bg-amber-500 w-2/4' };
  }
  if (score === 3) {
    return { score: 3, label: 'Good', barClass: 'bg-blue-500 w-3/4' };
  }
  return { score: 4, label: 'Strong', barClass: 'bg-green-600 w-full' };
}

export function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { data: validationResult, isLoading: isVerifying } =
    useValidateResetTokenQuery(token);
  const { mutateAsync: resetPassword, isPending } = useResetPasswordMutation();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const passwordValue = watch('password') || '';
  const strength = useMemo(
    () => getPasswordStrength(passwordValue),
    [passwordValue],
  );

  useEffect(() => {
    if (!token) {
      router.replace('/reset-password/expired');
      return;
    }
    if (!isVerifying && validationResult && !validationResult.valid) {
      router.replace('/reset-password/expired');
    }
  }, [token, isVerifying, validationResult, router]);

  const onSubmit = async (data: ResetPasswordFormValues) => {
    if (!token) {
      router.replace('/reset-password/expired');
      return;
    }

    try {
      setServerError(null);
      await resetPassword({
        token,
        password: data.password,
        confirmPassword: data.confirmPassword,
      });
      router.replace('/reset-password/success');
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const msg = (
        err as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;
      const resolvedMsg = Array.isArray(msg) ? msg[0] : msg;

      if (
        status === 400 &&
        typeof resolvedMsg === 'string' &&
        resolvedMsg.toLowerCase().includes('token')
      ) {
        router.replace('/reset-password/expired');
        return;
      }

      setServerError(
        resolvedMsg || 'An error occurred while resetting your password.',
      );
    }
  };

  if (!token || (!isVerifying && !validationResult?.valid)) {
    return (
      <div className="text-center py-8">
        <p className="text-sm text-muted-foreground">Redirecting...</p>
      </div>
    );
  }

  if (isVerifying) {
    return (
      <div className="text-center py-8">
        <p className="text-sm text-muted-foreground">Verifying your reset link...</p>
      </div>
    );
  }

  return (
    <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
      {serverError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm"
        >
          {serverError}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <Label htmlFor="password">New Password</Label>
          <div className="relative mt-1">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="pr-10"
              {...register('password')}
              disabled={isPending}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground/90"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {passwordValue ? (
            <div className="mt-2 space-y-1">
              <div className="h-1.5 w-full rounded-full bg-gray-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${strength.barClass}`}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Password strength: <span className="font-medium">{strength.label}</span>
              </p>
            </div>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">
              Minimum 8 characters. Using letters, numbers, and symbols is recommended.
            </p>
          )}
          {errors.password && (
            <p className="mt-1 text-sm text-red-600">
              {errors.password.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="confirmPassword">Confirm New Password</Label>
          <div className="relative mt-1">
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="pr-10"
              {...register('confirmPassword')}
              disabled={isPending}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? 'Hide confirm password'
                  : 'Show confirm password'
              }
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground/90"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-sm text-red-600">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? 'Resetting password...' : 'Reset Password'}
        </Button>

        <div className="text-center text-sm">
          <Link
            href="/login"
            className="font-medium text-blue-600 hover:text-blue-500"
          >
            Back to login
          </Link>
        </div>
      </div>
    </form>
  );
}
