'use client';

import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import { getVisitsColumns } from './visits-columns';
import { useGetVisitsQuery } from '@/hooks/visits/useGetVisitsQuery';
import { useDataTable } from '@/hooks/table/useDataTable';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function VisitsTable() {
  const {
    queryState,
    isPending,
    setPage,
    setLimit,
    setFilter,
    toggleSort,
    resetFilters,
  } = useDataTable();

  // Visit backend endpoint does not filter by `search` text; filter loaded rows client-side to avoid duplicate calls
  const [localSearch, setLocalSearch] = useState('');

  const apiParams = useMemo(() => {
    const startDate =
      typeof queryState.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(queryState.startDate)
        ? new Date(`${queryState.startDate}T00:00:00.000+05:30`).toISOString()
        : undefined;
    const endDate =
      typeof queryState.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(queryState.endDate)
        ? new Date(`${queryState.endDate}T23:59:59.999+05:30`).toISOString()
        : undefined;

    return {
      page: queryState.page || 1,
      limit: queryState.limit || 10,
      sortBy: queryState.sortBy || 'started_at',
      sortOrder: (queryState.sortOrder?.toUpperCase() as 'ASC' | 'DESC') || 'DESC',
      status: queryState.status as string | undefined,
      startDate,
      endDate,
    };
  }, [queryState.page, queryState.limit, queryState.sortBy, queryState.sortOrder, queryState.status, queryState.startDate, queryState.endDate]);

  const { data, isLoading, isFetching, isError, error, refetch } = useGetVisitsQuery(apiParams);

  const filteredData = useMemo(() => {
    if (!data?.data) return data;
    const q = localSearch.trim().toLowerCase();
    if (!q) return data;
    const rows = data.data.filter((v) => {
      const shopName = v.shop?.name?.toLowerCase() || '';
      const salesmanName = v.salesman?.full_name?.toLowerCase() || '';
      const reason = v.no_order_reason?.toLowerCase() || '';
      const orderNum = v.orders?.[0]?.order_number?.toLowerCase() || '';
      return (
        shopName.includes(q) ||
        salesmanName.includes(q) ||
        reason.includes(q) ||
        orderNum.includes(q)
      );
    });
    return { ...data, data: rows };
  }, [data, localSearch]);

  const columns = useMemo(
    () =>
      getVisitsColumns({
        sortBy: queryState.sortBy || 'started_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) => toggleSort(field, 'desc'),
      }),
    [queryState.sortBy, queryState.sortOrder, toggleSort]
  );

  const statusValue = (queryState.status as string) || 'ALL';
  const statusLabel =
    statusValue === 'ACTIVE'
      ? 'Active'
      : statusValue === 'ONGOING'
        ? 'Ongoing'
        : statusValue === 'CLOSED'
          ? 'Closed'
          : 'All Statuses';

  const hasActiveFilters = Boolean(
    localSearch ||
      queryState.status ||
      queryState.startDate ||
      queryState.endDate ||
      queryState.sortBy ||
      queryState.sortOrder
  );

  return (
    <DataTable
      columns={columns}
      data={filteredData as any}
      isLoading={isLoading || isPending}
      isFetching={isFetching}
      isError={isError}
      error={error as Error | null}
      onRetry={refetch}
      onRefresh={refetch}
      searchQuery={localSearch}
      onSearchChange={setLocalSearch}
      searchPlaceholder="Search shop, salesman, order, reason..."
      filters={
          <Select
            value={statusValue}
            onValueChange={(val) =>
              setFilter('status', !val || val === 'ALL' ? undefined : val)
            }
          >
            <SelectTrigger className="h-8 w-[150px] bg-background text-xs">
              <SelectValue placeholder="All Statuses">{statusLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="ONGOING">Ongoing</SelectItem>
              <SelectItem value="CLOSED">Closed</SelectItem>
            </SelectContent>
          </Select>
      }
      moreFilters={
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Visit Date:</span>
          <Input
            type="date"
            aria-label="Visits from date"
            className="h-8 w-auto bg-background text-xs"
            value={(queryState.startDate as string) || ''}
            onChange={(e) => setFilter('startDate', e.target.value || undefined)}
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="date"
            aria-label="Visits to date"
            className="h-8 w-auto bg-background text-xs"
            value={(queryState.endDate as string) || ''}
            onChange={(e) => setFilter('endDate', e.target.value || undefined)}
          />
        </div>
      }
      moreFiltersCount={
        [queryState.startDate, queryState.endDate].filter(Boolean).length
      }
      hasActiveFilters={hasActiveFilters}
      onResetFilters={() => {
        setLocalSearch('');
        resetFilters();
      }}
      onPageChange={setPage}
      onLimitChange={setLimit}
    />
  );
}
