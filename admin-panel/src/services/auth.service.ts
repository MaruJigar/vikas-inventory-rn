import { api } from '@/lib/api/axios';
import { AuthDto } from '@/types/api/auth.types';
import { User } from '@/store/useAuthStore';

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user?: {
    id: string;
    email: string;
    role: string;
    roles?: string[];
    permissions?: string[];
    full_name?: string;
  };
}

export const authService = {
  login: (data: AuthDto) => api.post<LoginResponse>('/auth/login', data).then(res => res.data),
  refreshToken: () => api.post<LoginResponse>('/auth/refresh').then(res => res.data),
  me: () => api.get<{ userId?: string; id?: string; email: string; role: string; roles?: string[]; permissions?: string[] }>('/auth/me').then((res) => {
    const data = res.data;
    return {
      id: data.userId || data.id || '',
      userId: data.userId || data.id || '',
      email: data.email,
      role: data.role,
      roles: data.roles || [data.role],
      permissions: data.permissions || [],
      name: data.email ? data.email.split('@')[0] : 'Admin',
    } as User;
  }),
};
