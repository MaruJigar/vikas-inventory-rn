'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ForgotPasswordFormValues,
  forgotPasswordSchema,
} from '@/lib/validation/auth/forgot-password.schema';
import { useForgotPasswordMutation } from '@/hooks/auth/useForgotPasswordMutation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';

export function ForgotPasswordForm() {
  const [isSuccess, setIsSuccess] = useState(false);
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);
  const { mutateAsync: forgotPassword, isPending } = useForgotPasswordMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setRateLimitError(null);
    try {
      await forgotPassword({ email: data.email.trim().toLowerCase() });
      setIsSuccess(true);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 429) {
        setRateLimitError(
          'Too many recovery attempts. Please wait a minute before trying again.',
        );
        return;
      }
      // Show generic confirmation to prevent account enumeration
      setIsSuccess(true);
    }
  };

  if (isSuccess) {
    return (
      <div className="space-y-6 text-center">
        <div
          role="status"
          className="bg-green-50 border border-green-200 text-green-800 px-4 py-4 rounded-md text-sm"
        >
          If an account exists for this email address, you will receive a password reset link shortly.
        </div>
        <div>
          <Link
            href="/login"
            className="text-sm font-medium text-blue-600 hover:text-blue-500"
          >
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
      {rateLimitError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm"
        >
          {rateLimitError}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="mt-1"
            {...register('email')}
            disabled={isPending}
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col space-y-4">
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? 'Sending reset link...' : 'Send reset link'}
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
