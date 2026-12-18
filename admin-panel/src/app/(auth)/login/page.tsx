'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuthStore } from '@/store/useAuthStore';
import { useRouter } from 'next/navigation';
import { authService } from '@/services/auth.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';

const loginSchema = z.object({
  email: z.string().trim().email({ message: "Invalid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const login = useAuthStore((state) => state.login);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      setError(null);
      const email = data.email.trim();
      const response = await authService.login({ email_or_phone: email, password: data.password });
      if (response && response.access_token) {
        // Decode JWT to extract user info
        const token = response.access_token;
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        const payload = JSON.parse(jsonPayload);

        let role = response.user?.role || payload.role;
        if (role === 'DISTRIBUTOR') role = 'DISTRIBUTOR_ADMIN';
        if (role === 'MANUFACTURER') role = 'MANUFACTURER_ADMIN';

        const roles = Array.isArray(response.user?.roles)
          ? response.user.roles
          : Array.isArray(payload.roles)
            ? payload.roles
            : role
              ? [role]
              : [];

        const permissions = Array.isArray(response.user?.permissions)
          ? response.user.permissions
          : Array.isArray(payload.permissions)
            ? payload.permissions
            : [];

        const user = {
          id: response.user?.id || payload.sub,
          userId: response.user?.id || payload.sub,
          email: response.user?.email || payload.email,
          role,
          roles,
          permissions,
          name:
            response.user?.full_name ||
            (payload.email ? payload.email.split('@')[0] : 'Admin'),
        };

        // Set cookies for Next.js middleware
        document.cookie = `accessToken=${token}; path=/; max-age=604800; SameSite=Lax`;
        document.cookie = `refreshToken=${response.refresh_token}; path=/; max-age=604800; SameSite=Lax`;

        login(user as import('@/store/useAuthStore').User, token);

        if (role === 'SALESMAN') {
          setError('Salesman accounts must sign in using the mobile application (app.avchousehold.com).');
          return;
        }

        window.location.href = '/dashboard';
      }
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const error = err as { response?: { data?: { message?: string } } };
        setError(error.response?.data?.message || 'Failed to login');
      } else {
        setError('Failed to login');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-card p-8 rounded-xl shadow-lg">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-foreground">
            Vikas Inventory
          </h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Sign in to your admin account
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                className="mt-1"
                {...register("email")}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                className="mt-1"
                {...register("password")}
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end">
            <div className="text-sm">
              <Link href="/forgot-password" className="font-medium text-blue-600 hover:text-blue-500">
                Forgot Password?
              </Link>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  );
}
