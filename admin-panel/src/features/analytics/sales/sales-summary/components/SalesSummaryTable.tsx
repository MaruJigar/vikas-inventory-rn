'use client';

import React, { useMemo, useState } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table/DataTable';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { SalesReportItem } from '../types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface SalesSummaryTableProps {
  data: SalesReportItem[];
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}

export function SalesSummaryTable({
  data,
  isLoading,
  isFetching,
  isError,
  error,
  onRetry,
}: SalesSummaryTableProps) {
  const items = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const categories = useMemo(
    () =>
      Array.from(
        new Set(items.map((item) => item.categoryName).filter((c): c is string => Boolean(c)))
      ).sort(),
    [items]
  );

  const filteredItems = useMemo(() => {
    if (categoryFilter === 'ALL') return items;
    if (categoryFilter === 'UNCATEGORIZED') return items.filter((i) => !i.categoryName);
    return items.filter((i) => i.categoryName === categoryFilter);
  }, [items, categoryFilter]);

  const columns = useMemo<ColumnDef<SalesReportItem>[]>(
    () => [
      {
        accessorKey: 'productName',
        header: ({ column }) => <DataTableColumnHeader title="Product Name" column={column} />,
        cell: ({ row }) => (
          <span className="font-medium text-foreground">{row.original.productName || '—'}</span>
        ),
      },
      {
        accessorKey: 'sku',
        header: ({ column }) => <DataTableColumnHeader title="SKU" column={column} />,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">{row.original.sku || '—'}</span>
        ),
      },
      {
        accessorKey: 'categoryName',
        header: ({ column }) => <DataTableColumnHeader title="Category" column={column} />,
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.categoryName || 'Uncategorized'}</span>
        ),
      },
      {
        accessorKey: 'quantitySold',
        header: ({ column }) => (
          <DataTableColumnHeader title="Quantity Sold" column={column} align="right" />
        ),
        cell: ({ row }) => (
          <div className="text-right font-medium">
            {Number(row.original.quantitySold || 0).toLocaleString()}
          </div>
        ),
      },
      {
        id: 'grossAmount',
        accessorFn: (row) => Number(row.grossAmount ?? row.totalRevenue ?? 0),
        header: ({ column }) => (
          <DataTableColumnHeader title="Gross Amount (₹)" column={column} align="right" />
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono text-sm text-muted-foreground">
            ₹
            {Number(row.original.grossAmount ?? row.original.totalRevenue ?? 0).toLocaleString(
              'en-IN',
              { maximumFractionDigits: 2 }
            )}
          </div>
        ),
      },
      {
        accessorKey: 'totalRevenue',
        header: ({ column }) => (
          <DataTableColumnHeader title="Net Revenue (₹)" column={column} align="right" />
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono text-sm font-semibold text-foreground">
            ₹
            {Number(row.original.totalRevenue || 0).toLocaleString('en-IN', {
              maximumFractionDigits: 2,
            })}
          </div>
        ),
      },
    ],
    []
  );

  return (
    <DataTable
      columns={columns}
      data={filteredItems}
      clientSide
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      error={error}
      onRetry={onRetry}
      searchPlaceholder="Search product, SKU, category..."
      filters={
        categories.length > 0 ? (
          <Select
            value={categoryFilter}
            onValueChange={(val) => setCategoryFilter(val || 'ALL')}
          >
            <SelectTrigger className="h-9 w-[180px] bg-background">
              <SelectValue placeholder="All Categories">
                {categoryFilter === 'ALL'
                  ? 'All Categories'
                  : categoryFilter === 'UNCATEGORIZED'
                    ? 'Uncategorized'
                    : categoryFilter}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Categories</SelectItem>
              <SelectItem value="UNCATEGORIZED">Uncategorized</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : undefined
      }
      hasActiveFilters={categoryFilter !== 'ALL'}
      onResetFilters={() => setCategoryFilter('ALL')}
      emptyMessage="No sales data found."
      emptySubMessage="Try selecting a different period or clearing filters."
    />
  );
}
