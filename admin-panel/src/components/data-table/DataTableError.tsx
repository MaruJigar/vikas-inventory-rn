'use client';

import { AlertCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DataTableErrorProps {
  error?: Error | null;
  onRetry?: () => void;
}

function getFriendlyErrorDetails(error?: Error | null) {
  const errObj = error as {
    response?: { status?: number; data?: { message?: string } };
    statusCode?: number;
    message?: string;
  } | null;

  const status = errObj?.response?.status ?? errObj?.statusCode;
  const serverMessage = errObj?.response?.data?.message || errObj?.message;

  if (status === 403) {
    return {
      title: 'Access restricted',
      message: serverMessage || 'You do not have permission to view this resource.',
      isForbidden: true,
    };
  }
  if (status === 404) {
    return {
      title: 'Resource unavailable',
      message: serverMessage || 'The requested endpoint or records could not be found on the server.',
      isForbidden: false,
    };
  }
  return {
    title: 'Failed to load data',
    message: serverMessage || 'An unexpected error occurred while fetching data. Please try again.',
    isForbidden: false,
  };
}

export function DataTableError({ error, onRetry }: DataTableErrorProps) {
  const { title, message, isForbidden } = getFriendlyErrorDetails(error);
  const Icon = isForbidden ? ShieldAlert : AlertCircle;

  return (
    <div className="rounded-lg border border-destructive/25 bg-destructive/5 p-6">
      <div className="flex flex-col items-center justify-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 mb-3">
          <Icon className="h-6 w-6 text-destructive" />
        </div>
        <h3 className="text-base font-semibold text-destructive">{title}</h3>
        <p className="mt-1.5 text-sm text-muted-foreground max-w-md">{message}</p>
        {onRetry && !isForbidden && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="mt-4"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Retry
          </Button>
        )}
      </div>
    </div>
  );
}
