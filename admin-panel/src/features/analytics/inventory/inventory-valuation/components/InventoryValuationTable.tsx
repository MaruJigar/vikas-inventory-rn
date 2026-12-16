'use client';

import React, { useMemo, useState } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table/DataTable';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { InventoryReportItem } from '../types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface InventoryValuationTableProps {
  data: InventoryReportItem[];
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}

export function InventoryValuationTable({
  data,
  isLoading,
  isFetching,
  isError,
  error,
  onRetry,
}: InventoryValuationTableProps) {
  const items = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'OUT_OF_STOCK'>('ALL');

  const categories = useMemo(
    () =>
      Array.from(
        new Set(items.map((item) => item.categoryName).filter((c): c is string => Boolean(c)))
      ).sort(),
    [items]
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter === 'UNCATEGORIZED' && item.categoryName) return false;
      if (categoryFilter !== 'ALL' && categoryFilter !== 'UNCATEGORIZED' && item.categoryName !== categoryFilter) return false;
      if (stockFilter === 'IN_STOCK' && Number(item.availableQuantity || 0) <= 0) return false;
      if (stockFilter === 'OUT_OF_STOCK' && Number(item.availableQuantity || 0) > 0) return false;
      return true;
    });
  }, [items, categoryFilter, stockFilter]);

  const columns = useMemo<ColumnDef<InventoryReportItem>[]>(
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
        accessorKey: 'availableQuantity',
        header: ({ column }) => (
          <DataTableColumnHeader title="Available Qty" column={column} align="right" />
        ),
        cell: ({ row }) => (
          <div className="text-right font-medium">
            {Number(row.original.availableQuantity || 0).toLocaleString()}
          </div>
        ),
      },
      {
        accessorKey: 'reservedQuantity',
        header: ({ column }) => (
          <DataTableColumnHeader title="Reserved Qty" column={column} align="right" />
        ),
        cell: ({ row }) => (
          <div className="text-right text-muted-foreground">
            {Number(row.original.reservedQuantity || 0).toLocaleString()}
          </div>
        ),
      },
      {
        accessorKey: 'mrp',
        header: ({ column }) => <DataTableColumnHeader title="MRP (₹)" column={column} align="right" />,
        cell: ({ row }) => (
          <div className="text-right font-mono text-sm">
            ₹{Number(row.original.mrp || 0).toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'stockValue',
        header: ({ column }) => (
          <DataTableColumnHeader title="Stock Value (₹)" column={column} align="right" />
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono text-sm font-semibold">
            ₹
            {Number(row.original.stockValue || 0).toLocaleString('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        ),
      },
    ],
    []
  );

  const hasActiveFilters = categoryFilter !== 'ALL' || stockFilter !== 'ALL';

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
        <>
          {categories.length > 0 && (
            <Select
              value={categoryFilter}
              onValueChange={(val) => setCategoryFilter(val || 'ALL')}
            >
              <SelectTrigger className="h-9 w-[170px] bg-background">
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
          )}

          <Select
            value={stockFilter}
            onValueChange={(val) => setStockFilter((val as typeof stockFilter) || 'ALL')}
          >
            <SelectTrigger className="h-9 w-[150px] bg-background">
              <SelectValue placeholder="All Stock">
                {stockFilter === 'IN_STOCK'
                  ? 'In Stock'
                  : stockFilter === 'OUT_OF_STOCK'
                    ? 'Out of Stock'
                    : 'All Stock'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Stock</SelectItem>
              <SelectItem value="IN_STOCK">In Stock</SelectItem>
              <SelectItem value="OUT_OF_STOCK">Out of Stock</SelectItem>
            </SelectContent>
          </Select>
        </>
      }
      hasActiveFilters={hasActiveFilters}
      onResetFilters={() => {
        setCategoryFilter('ALL');
        setStockFilter('ALL');
      }}
      emptyMessage="No inventory valuation records found."
    />
  );
}
