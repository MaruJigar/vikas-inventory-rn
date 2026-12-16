import { apiClient } from '@/api/client';
import type {
  AuthTokens,
  LoginPayload,
  RegisterDistributorPayload,
  RegisterDistributorResponse,
  User,
} from '@/types/auth';

export const authApi = {
  login: (payload: LoginPayload) =>
    apiClient.post<AuthTokens>('/auth/login', payload).then((r) => r.data),

  // Public route. Rejects a duplicate email/phone with 400.
  registerDistributor: (payload: RegisterDistributorPayload) =>
    apiClient
      .post<RegisterDistributorResponse>('/auth/register/distributor', payload)
      .then((r) => r.data),

  me: () => apiClient.get<User>('/auth/me').then((r) => r.data),

  logout: () => apiClient.post('/auth/logout').then((r) => r.data),

  // Sends a password-reset link to the email (if an account exists). The
  // backend always returns the same generic message to prevent enumeration.
  forgotPassword: (email: string) =>
    apiClient
      .post<{ message: string }>('/auth/forgot-password', {
        email: email.trim().toLowerCase(),
      })
      .then((r) => r.data),

  validateResetToken: (token: string) =>
    apiClient
      .get<{ valid: boolean }>(
        `/auth/reset-password/validate?token=${encodeURIComponent(token)}`,
      )
      .then((r) => r.data),

  resetPassword: (payload: {
    token: string;
    password: string;
    confirmPassword: string;
  }) =>
    apiClient
      .post<{ message: string }>('/auth/reset-password', payload)
      .then((r) => r.data),
};
