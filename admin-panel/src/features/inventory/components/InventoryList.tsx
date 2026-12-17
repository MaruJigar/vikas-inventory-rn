'use client';

import { useMemo, useState } from 'react';
import { useInventoryQuery } from '@/hooks/inventory/useInventoryQuery';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useAuthStore } from '@/store/useAuthStore';
import { canPerform } from '@/lib/auth/guards';
import { InventoryDto } from '@/types/api/inventory.types';
import { getInventoryColumns } from './inventory-columns';
import { DataTable } from '@/components/data-table/DataTable';
import { AdjustStockDialog } from './adjust-stock-dialog';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function InventoryList() {
  const user = useAuthStore((s) => s.user);
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const canUpdate = canPerform(user, 'inventory', 'update');

  const {
    queryState,
    isPending,
    setPage,
    setLimit,
    setSearch,
    toggleSort,
    resetFilters,
  } = useDataTable();

  const [stockFilter, setStockFilter] = useState<'ALL' | 'NORMAL' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const [localSearch, setLocalSearch] = useState('');
  const [selectedInventory, setSelectedInventory] = useState<InventoryDto | undefined>();
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);

  // Backend supports search server-side for SUPER_ADMIN only; for other roles filter loaded rows locally
  const apiParams = useMemo(() => {
    const params: Record<string, unknown> = {
      page: queryState.page || 1,
      limit: queryState.limit || 20,
      sortBy: queryState.sortBy || 'updated_at',
      sortOrder: queryState.sortOrder || 'desc',
    };
    if (isSuperAdmin && queryState.search) {
      params.search = queryState.search;
    }
    return params;
  }, [queryState.page, queryState.limit, queryState.sortBy, queryState.sortOrder, queryState.search, isSuperAdmin]);

  const { data, isLoading, isFetching, isError, error, refetch } = useInventoryQuery(apiParams);

  const filteredData = useMemo(() => {
    if (!data?.data) return data;
    const rows = data.data.filter((item) => {
      if (stockFilter !== 'ALL' && (item.stock_status || 'NORMAL') !== stockFilter) {
        return false;
      }
      if (!isSuperAdmin && localSearch.trim()) {
        const q = localSearch.trim().toLowerCase();
        const name = item.product?.name?.toLowerCase() || '';
        const sku = item.product?.sku?.toLowerCase() || '';
        if (!name.includes(q) && !sku.includes(q)) return false;
      }
      return true;
    });
    return { ...data, data: rows };
  }, [data, stockFilter, isSuperAdmin, localSearch]);

  const columns = useMemo(
    () =>
      getInventoryColumns({
        onAdjustStock: canUpdate
          ? (inv) => {
              setSelectedInventory(inv);
              setIsAdjustOpen(true);
            }
          : undefined,
        sortBy: queryState.sortBy || 'updated_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) => toggleSort(field, 'desc'),
      }),
    [canUpdate, queryState.sortBy, queryState.sortOrder, toggleSort]
  );

  const stockLabel =
    stockFilter === 'NORMAL'
      ? 'Normal'
      : stockFilter === 'LOW_STOCK'
        ? 'Low Stock'
        : stockFilter === 'OUT_OF_STOCK'
          ? 'Out of Stock'
          : 'All Stock Levels';

  const hasActiveFilters = Boolean(
    (isSuperAdmin ? queryState.search : localSearch) ||
      stockFilter !== 'ALL' ||
      queryState.sortBy ||
      queryState.sortOrder
  );

  return (
    <div className="space-y-4">
      <DataTable
        columns={columns}
        data={filteredData}
        isLoading={isLoading || isPending}
        isFetching={isFetching}
        isError={isError}
        error={error as Error | null}
        onRetry={refetch}
        onRefresh={refetch}
        searchQuery={isSuperAdmin ? queryState.search || '' : localSearch}
        onSearchChange={isSuperAdmin ? setSearch : setLocalSearch}
        searchPlaceholder="Search product name or SKU..."
        filters={
          <Select
            value={stockFilter}
            onValueChange={(val) =>
              setStockFilter((val as typeof stockFilter) || 'ALL')
            }
          >
            <SelectTrigger className="h-8 w-[160px] bg-background text-xs">
              <SelectValue placeholder="All Stock Levels">{stockLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Stock Levels</SelectItem>
              <SelectItem value="NORMAL">Normal</SelectItem>
              <SelectItem value="LOW_STOCK">Low Stock</SelectItem>
              <SelectItem value="OUT_OF_STOCK">Out of Stock</SelectItem>
            </SelectContent>
          </Select>
        }
        toolbarActions={
          canUpdate ? (
            <Button
              size="sm"
              className="h-8 text-xs"
              onClick={() => {
                setSelectedInventory(undefined);
                setIsAdjustOpen(true);
              }}
            >
              <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
              Add Opening Stock
            </Button>
          ) : undefined
        }
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => {
          setStockFilter('ALL');
          setLocalSearch('');
          resetFilters();
        }}
        onPageChange={setPage}
        onLimitChange={setLimit}
      />

      <AdjustStockDialog
        open={isAdjustOpen}
        onOpenChange={setIsAdjustOpen}
        inventory={selectedInventory}
      />
    </div>
  );
}
