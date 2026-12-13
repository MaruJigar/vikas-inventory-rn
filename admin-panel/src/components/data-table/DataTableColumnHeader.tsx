'use client';

import { Column } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface DataTableColumnHeaderProps<TData, TValue> {
  title: string;
  /** Client-side TanStack Table column (optional) */
  column?: Column<TData, TValue>;
  /** Server-side sort field name (optional) */
  field?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc' | 'ASC' | 'DESC';
  onSort?: (field: string) => void;
  className?: string;
  align?: 'left' | 'right';
}

export function DataTableColumnHeader<TData, TValue>({
  title,
  column,
  field,
  sortBy,
  sortOrder,
  onSort,
  className,
  align = 'left',
}: DataTableColumnHeaderProps<TData, TValue>) {
  // Server-side sorting takes precedence when onSort + field are supplied
  if (onSort && field) {
    const isActive = sortBy === field;
    const normalizedOrder = sortOrder?.toLowerCase();
    const Icon = !isActive
      ? ArrowUpDown
      : normalizedOrder === 'asc'
        ? ArrowUp
        : ArrowDown;

    return (
      <div className={cn('flex items-center', align === 'right' && 'justify-end', className)}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onSort(field)}
          className="-ml-2 h-8 px-2 font-medium text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          <span>{title}</span>
          <Icon className={cn('ml-1.5 h-3.5 w-3.5', isActive ? 'text-foreground' : 'text-muted-foreground/70')} />
        </Button>
      </div>
    );
  }

  // Client-side TanStack Table sorting
  if (column && column.getCanSort()) {
    const sorted = column.getIsSorted();
    const Icon = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ArrowUpDown;

    return (
      <div className={cn('flex items-center', align === 'right' && 'justify-end', className)}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            if (!sorted) {
              column.toggleSorting(false); // asc
            } else if (sorted === 'asc') {
              column.toggleSorting(true); // desc
            } else {
              column.clearSorting(); // default/unsorted
            }
          }}
          className="-ml-2 h-8 px-2 font-medium text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          <span>{title}</span>
          <Icon className={cn('ml-1.5 h-3.5 w-3.5', sorted ? 'text-foreground' : 'text-muted-foreground/70')} />
        </Button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'text-xs font-medium uppercase tracking-wider text-muted-foreground',
        align === 'right' && 'text-right',
        className
      )}
    >
      {title}
    </div>
  );
}
