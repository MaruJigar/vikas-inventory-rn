import { z } from 'zod';

/**
 * Error messages are i18n KEYS (not literal text) so screens can render
 * `t(error.message)` and stay reactive to language switches.
 */

export const loginSchema = z.object({
  email_or_phone: z.string().trim().min(1, 'validation.emailOrPhone'),
  password: z.string().min(6, 'validation.passwordMin'),
});
export type LoginForm = z.infer<typeof loginSchema>;

// Backend resets by EMAIL (sends a reset link), so this flow needs an email.
export const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'validation.required').email('validation.email'),
});
export type ForgotForm = z.infer<typeof forgotSchema>;

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'validation.passwordResetMin')
      .max(128, 'validation.passwordResetMin')
      .refine((v) => v.trim().length >= 8, {
        message: 'validation.passwordWhitespace',
      }),
    confirmPassword: z.string().min(1, 'validation.required'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'validation.passwordMismatch',
    path: ['confirmPassword'],
  });
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;
