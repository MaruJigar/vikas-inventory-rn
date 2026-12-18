import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ResetPasswordExpiredPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 bg-card p-8 rounded-xl shadow-lg text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
          <AlertTriangle className="h-6 w-6" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">
            Reset Link Invalid or Expired
          </h1>
          <p className="text-sm text-muted-foreground">
            This password reset link is invalid, has expired, or has already been used. Password reset links expire after 20 minutes for your security.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <Link href="/forgot-password" className="block">
            <Button className="w-full">Request a New Reset Link</Button>
          </Link>
          <div>
            <Link
              href="/login"
              className="text-sm font-medium text-blue-600 hover:text-blue-500"
            >
              Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
