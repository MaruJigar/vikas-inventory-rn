'use client';

import React, { useMemo, useState } from 'react';
import {
  ColumnDef,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Columns3, RefreshCw } from 'lucide-react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PaginatedResponse } from '@/types/api/common.types';
import { DataTableColumnHeader } from './DataTableColumnHeader';
import { cn } from '@/lib/utils';
import { DataTablePagination } from './DataTablePagination';
import { DataTableSkeleton } from './DataTableSkeleton';
import { DataTableEmpty } from './DataTableEmpty';
import { DataTableError } from './DataTableError';
import { DataTableToolbar } from './DataTableToolbar';

type FlatPaginatedShape<TData> = {
  data?: TData[] | null;
  meta?: PaginatedResponse<TData>['meta'];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
};

export type DataTableInput<TData> =
  | PaginatedResponse<TData>
  | FlatPaginatedShape<TData>
  | TData[]
  | null
  | undefined;

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data?: DataTableInput<TData>;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  /** Server-side pagination handlers */
  onPageChange?: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  /** Enable client-side sorting, global filtering, and pagination when data is full/unpaginated */
  clientSide?: boolean;
  initialPageSize?: number;
  /** Integrated toolbar options (optional — pages can also render toolbar outside) */
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  moreFilters?: React.ReactNode;
  moreFiltersCount?: number;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  onRefresh?: () => void;
  toolbarActions?: React.ReactNode;
  /** Show/hide columns toggle dropdown (defaults to true) */
  enableColumnVisibility?: boolean;
  initialColumnVisibility?: VisibilityState;
  stickyHeader?: boolean;
  emptyMessage?: string;
  emptySubMessage?: string;
  /** Optional click callback for a row */
  onRowClick?: (row: TData) => void;
  className?: string;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  isLoading = false,
  isFetching = false,
  isError = false,
  error = null,
  onRetry,
  onPageChange,
  onLimitChange,
  clientSide,
  initialPageSize = 10,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  filters,
  moreFilters,
  moreFiltersCount = 0,
  hasActiveFilters = false,
  onResetFilters,
  onRefresh,
  toolbarActions,
  enableColumnVisibility = true,
  initialColumnVisibility = {},
  stickyHeader = true,
  emptyMessage,
  emptySubMessage,
  onRowClick,
  className,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(initialColumnVisibility);
  const [clientGlobalFilter, setClientGlobalFilter] = useState('');
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: initialPageSize,
  });

  // Normalize rows cleanly across raw arrays, { data, meta }, { data, total, ... }, null, undefined
  const rows = useMemo<TData[]>(() => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.data)) return data.data;
    return [];
  }, [data]);

  // Normalize server pagination metadata if present
  const serverMeta = useMemo<PaginatedResponse<TData>['meta'] | undefined>(() => {
    if (!data || Array.isArray(data)) return undefined;
    if ('meta' in data && data.meta) return data.meta;
    const flat = data as FlatPaginatedShape<TData>;
    if (typeof flat.total === 'number') {
      const limit = flat.limit ?? 10;
      const page = flat.page ?? 1;
      const totalPages = flat.totalPages ?? Math.max(1, Math.ceil(flat.total / limit));
      return {
        total: flat.total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      };
    }
    return undefined;
  }, [data]);

  const isClientMode =
    clientSide !== undefined
      ? clientSide
      : Array.isArray(data) || !serverMeta || !onPageChange;

  const effectiveGlobalFilter =
    searchQuery !== undefined && onSearchChange === undefined && isClientMode
      ? searchQuery
      : clientGlobalFilter;

  const table = useReactTable({
    data: rows,
    columns,
    state: {
      sorting,
      columnVisibility,
      ...(isClientMode ? { globalFilter: effectiveGlobalFilter, pagination } : {}),
    },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    ...(isClientMode
      ? {
          onGlobalFilterChange: setClientGlobalFilter,
          onPaginationChange: setPagination,
          getSortedRowModel: getSortedRowModel(),
          getFilteredRowModel: getFilteredRowModel(),
          getPaginationRowModel: getPaginationRowModel(),
        }
      : {
          getCoreRowModel: getCoreRowModel(),
          getSortedRowModel: getSortedRowModel(),
          manualPagination: Boolean(serverMeta && onPageChange),
        }),
    getCoreRowModel: getCoreRowModel(),
  });

  const hideableColumns = table
    .getAllColumns()
    .filter((column) => column.getCanHide() && column.id !== 'actions');

  const columnVisibilityDropdown = enableColumnVisibility && hideableColumns.length > 0 ? (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-xs" />
        }
      >
        <Columns3 className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Columns</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {hideableColumns.map((column) => {
            const label =
              typeof column.columnDef.header === 'string'
                ? column.columnDef.header
                : column.id.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
            return (
              <DropdownMenuCheckboxItem
                key={column.id}
                className="capitalize cursor-pointer"
                checked={column.getIsVisible()}
                onCheckedChange={(value) => column.toggleVisibility(Boolean(value))}
              >
                {label}
              </DropdownMenuCheckboxItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : null;

  const hasIntegratedToolbar = Boolean(
    onSearchChange ||
      (isClientMode && searchQuery === undefined && onSearchChange === undefined && (filters || toolbarActions || onResetFilters)) ||
      filters ||
      onResetFilters ||
      onRefresh ||
      toolbarActions
  );

  // If clientSide is true and caller didn't provide custom search handler, wire toolbar search locally
  const toolbarSearchHandler =
    onSearchChange ?? (isClientMode && searchQuery === undefined ? (val: string) => {
      setClientGlobalFilter(val);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    } : undefined);
  const toolbarSearchValue =
    onSearchChange !== undefined ? searchQuery : isClientMode ? clientGlobalFilter : undefined;

  const paginationMeta = isClientMode
    ? {
        total: table.getFilteredRowModel().rows.length,
        page: table.getState().pagination.pageIndex + 1,
        limit: table.getState().pagination.pageSize,
        totalPages: Math.max(1, table.getPageCount()),
        hasNextPage: table.getCanNextPage(),
        hasPreviousPage: table.getCanPreviousPage(),
      }
    : serverMeta;

  const handlePageChange = isClientMode
    ? (p: number) => table.setPageIndex(Math.max(0, p - 1))
    : onPageChange;

  const handleLimitChange = isClientMode
    ? (newLimit: number) => {
        setPagination({ pageIndex: 0, pageSize: newLimit });
      }
    : onLimitChange;

  if (isError) {
    return <DataTableError error={error} onRetry={onRetry || onRefresh} />;
  }

  const visibleRowCount = table.getRowModel().rows.length;

  return (
    <div className={cn('space-y-3', className)}>
      {hasIntegratedToolbar ? (
        <DataTableToolbar
          searchQuery={toolbarSearchValue}
          onSearchChange={toolbarSearchHandler}
          searchPlaceholder={searchPlaceholder}
          filters={filters}
          moreFilters={moreFilters}
          moreFiltersCount={moreFiltersCount}
          hasActiveFilters={hasActiveFilters || (isClientMode && Boolean(clientGlobalFilter))}
          onResetFilters={
            onResetFilters ??
            (isClientMode
              ? () => {
                  setClientGlobalFilter('');
                  setSorting([]);
                  setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                }
              : undefined)
          }
          onRefresh={onRefresh}
          isRefreshing={isFetching}
          columnVisibilityMenu={columnVisibilityDropdown}
          actions={toolbarActions}
        />
      ) : (
        (columnVisibilityDropdown || onRefresh) && (
          <div className="flex items-center justify-end gap-2">
            {columnVisibilityDropdown}
            {onRefresh && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRefresh}
                disabled={isFetching}
                className="h-9"
              >
                <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', isFetching && 'animate-spin')} />
                Refresh
              </Button>
            )}
          </div>
        )
      )}

      <div className="rounded-lg border bg-card overflow-hidden">
        <div className="relative w-full overflow-x-auto max-h-[72vh]">
          <Table>
            <TableHeader
              className={cn(
                'bg-muted/60',
                stickyHeader && 'sticky top-0 z-10 backdrop-blur-xs shadow-[inset_0_-1px_0_var(--border)]'
              )}
            >
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-transparent">
                  {headerGroup.headers.map((header) => {
                    const rawHeader = header.column.columnDef.header;
                    const canAutoSort =
                      typeof rawHeader === 'string' &&
                      header.column.getCanSort() &&
                      header.column.id !== 'actions' &&
                      header.column.id !== 'thumbnail';

                    return (
                      <TableHead
                        key={header.id}
                        className="h-[34px] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                      >
                        {header.isPlaceholder ? null : canAutoSort ? (
                          <DataTableColumnHeader
                            title={rawHeader}
                            column={header.column}
                          />
                        ) : (
                          flexRender(rawHeader, header.getContext())
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <DataTableSkeleton
                  columns={table.getVisibleLeafColumns().length || columns.length}
                  rows={paginationMeta?.limit ? Math.min(paginationMeta.limit, 10) : 10}
                />
              ) : visibleRowCount > 0 ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && 'selected'}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={cn(
                      'transition-colors',
                      onRowClick && 'cursor-pointer',
                      isFetching && 'opacity-70'
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="px-3 py-1.5 text-sm">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={table.getVisibleLeafColumns().length || columns.length}
                    className="h-32 text-center"
                  >
                    <DataTableEmpty
                      message={emptyMessage}
                      subMessage={emptySubMessage}
                      onResetFilters={
                        hasActiveFilters && onResetFilters ? onResetFilters : undefined
                      }
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {paginationMeta && handlePageChange && (
        <DataTablePagination
          meta={paginationMeta}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange || (() => {})}
        />
      )}
    </div>
  );
}
