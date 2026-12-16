'use client';

import React, { useState } from 'react';
import { RefreshCw, RotateCcw, SlidersHorizontal } from 'lucide-react';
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
  moreFilters?: React.ReactNode;
  moreFiltersCount?: number;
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
  moreFilters,
  moreFiltersCount = 0,
  hasActiveFilters = false,
  onResetFilters,
  onRefresh,
  isRefreshing = false,
  columnVisibilityMenu,
  actions,
  className,
}: DataTableToolbarProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-lg border bg-card px-3 py-2.5 shadow-xs',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {onSearchChange && (
          <DataTableSearch
            initialValue={searchQuery}
            onSearch={onSearchChange}
            placeholder={searchPlaceholder}
            delay={searchDelay}
          />
        )}
        <DataTableFilters>{filters}</DataTableFilters>
        {moreFilters && (
          <Button
            type="button"
            variant={moreOpen || moreFiltersCount > 0 ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setMoreOpen((v) => !v)}
            className="h-8 px-2.5 text-xs gap-1.5"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            More Filters
            {moreFiltersCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold">
                {moreFiltersCount}
              </span>
            )}
          </Button>
        )}
        {hasActiveFilters && onResetFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Clear
          </Button>
        )}

        {(columnVisibilityMenu || onRefresh || actions) && (
          <div className="flex flex-wrap items-center gap-2 ml-auto shrink-0">
            {columnVisibilityMenu}
            {onRefresh && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="h-8 px-2.5 text-xs"
              >
                <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', isRefreshing && 'animate-spin')} />
                Refresh
              </Button>
            )}
            {actions}
          </div>
        )}
      </div>

      {moreFilters && moreOpen && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
          {moreFilters}
        </div>
      )}
    </div>
  );
}
