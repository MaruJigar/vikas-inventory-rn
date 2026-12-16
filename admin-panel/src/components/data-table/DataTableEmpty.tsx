'use client';

import { Inbox, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DataTableEmptyProps {
  message?: string;
  subMessage?: string;
  onResetFilters?: () => void;
}

export function DataTableEmpty({
  message = 'No records found.',
  subMessage = 'Try adjusting your search or filter criteria.',
  onResetFilters,
}: DataTableEmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
        <Inbox className="h-6 w-6 text-muted-foreground" />
      </div>
      <h3 className="text-base font-medium text-foreground">{message}</h3>
      {subMessage && (
        <p className="mt-1 text-sm text-muted-foreground max-w-sm">{subMessage}</p>
      )}
      {onResetFilters && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={onResetFilters}
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
          Clear filters
        </Button>
      )}
    </div>
  );
}
