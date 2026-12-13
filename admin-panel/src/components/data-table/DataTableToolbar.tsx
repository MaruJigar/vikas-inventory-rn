'use client';

import React from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTableSearch } from './DataTableSearch';
import { DataTableFilters } from './DataTableFilters';
import { cn } from '@/lib/utils';

interface DataTableToolbarProps {
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchDelay?: number;
  filters?: React.ReactNode;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  columnVisibilityMenu?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function DataTableToolbar({
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  searchDelay,
  filters,
  hasActiveFilters = false,
  onResetFilters,
  onRefresh,
  isRefreshing = false,
  columnVisibilityMenu,
  actions,
  className,
}: DataTableToolbarProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-lg border bg-card p-3 sm:p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        {onSearchChange && (
          <DataTableSearch
            initialValue={searchQuery}
            onSearch={onSearchChange}
            placeholder={searchPlaceholder}
            delay={searchDelay}
          />
        )}
        <DataTableFilters>{filters}</DataTableFilters>
        {hasActiveFilters && onResetFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-9 px-2.5 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
            Clear filters
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {columnVisibilityMenu}
        {onRefresh && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-9"
          >
            <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', isRefreshing && 'animate-spin')} />
            Refresh
          </Button>
        )}
        {actions}
      </div>
    </div>
  );
}
