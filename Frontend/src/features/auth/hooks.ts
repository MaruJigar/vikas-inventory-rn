import { useMutation, useQuery } from '@tanstack/react-query';

import { authApi } from '@/features/auth/api';
import { useAuthStore } from '@/store/useAuthStore';
import type { LoginPayload } from '@/types/auth';

/**
 * Login: backend returns tokens only, so we persist them and then fetch
 * `/auth/me` to load the user (role + approval_status) for routing.
 */
export function useLogin() {
  const setTokens = useAuthStore((s) => s.setTokens);
  const setUser = useAuthStore((s) => s.setUser);

  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const tokens = await authApi.login(payload);
      await setTokens(tokens);
      const user = await authApi.me();
      setUser(user);
      return user;
    },
  });
}

/** Request a password-reset email. Backend responds 200 regardless of whether
 * the email exists (anti-enumeration), so success just means "request sent". */
export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => authApi.forgotPassword(email),
  });
}

export function useValidateResetToken(token?: string) {
  return useQuery({
    queryKey: ['auth', 'reset-password-validate', token],
    queryFn: () =>
      token ? authApi.validateResetToken(token) : Promise.resolve({ valid: false }),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (payload: {
      token: string;
      password: string;
      confirmPassword: string;
    }) => authApi.resetPassword(payload),
  });
}

/** Re-fetch the current user — used by the waiting screen's "refresh status". */
export function useMe(enabled: boolean) {
  const setUser = useAuthStore((s) => s.setUser);
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const user = await authApi.me();
      setUser(user);
      return user;
    },
    enabled,
  });
}
