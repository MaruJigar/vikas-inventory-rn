import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ResetPasswordSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 bg-card p-8 rounded-xl shadow-lg text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">
            Password Updated
          </h1>
          <p className="text-sm text-muted-foreground">
            Your password has been updated successfully. All previous active sessions have been signed out. Please sign in with your new password.
          </p>
        </div>

        <div className="pt-2">
          <Link href="/login" className="block">
            <Button className="w-full">Return to Login</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
