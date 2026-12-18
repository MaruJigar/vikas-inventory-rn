'use client';

import { Suspense, useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { DataTable } from '@/components/data-table/DataTable';
import { Skeleton } from '@/components/ui/skeleton';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useBackordersQuery } from '@/hooks/orders/useBackordersQuery';
import { getBackordersColumns } from '@/features/orders/backorders-columns';
import { useAuthStore } from '@/store/useAuthStore';
import { canPerform } from '@/lib/auth/guards';
import { BackorderDetailsDrawer } from '@/features/orders/components/backorder-details-drawer';
import { ResolveBackorderDialog } from '@/features/orders/components/resolve-backorder-dialog';
import { BackorderDto } from '@/types/api/order.types';
import { ReportExportButton } from '@/components/reporting/ReportExportButton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DonutSummaryCard, HorizontalBarChartCard } from '@/components/charts/SimpleCharts';

function BackordersPageContent() {
  const user = useAuthStore((state) => state.user);
  const canResolve = canPerform(user, 'backorders', 'update');
  const [selectedBackorder, setSelectedBackorder] = useState<BackorderDto | null>(null);
  const [resolvingBackorder, setResolvingBackorder] = useState<BackorderDto | null>(null);

  const {
    queryState,
    isPending,
    setPage,
    setLimit,
    setSearch,
    setFilter,
    resetFilters,
  } = useDataTable();

  const { data, isLoading, isFetching, isError, error, refetch } = useBackordersQuery(queryState);

  const columns = useMemo(
    () =>
      getBackordersColumns({
        userRole: user?.role,
        canResolve,
        onViewDetails: (backorder) => setSelectedBackorder(backorder),
        onResolve: (backorder) => setResolvingBackorder(backorder),
      }),
    [user?.role, canResolve]
  );

  const statusValue = (queryState.status as string) || 'all';
  const statusLabel =
    statusValue === 'OPEN'
      ? 'Open'
      : statusValue === 'PARTIALLY_ALLOCATED'
        ? 'Partially Allocated'
        : statusValue === 'RESOLVED'
          ? 'Resolved'
          : statusValue === 'CANCELLED'
            ? 'Cancelled'
            : 'All Statuses';

  const hasActiveFilters = Boolean(queryState.search || queryState.status);

  return (
    <AppLayout>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Backorders</h1>
            <p className="text-xs text-muted-foreground">
              Manage product allocation shortages and fulfillments.
            </p>
          </div>
          <ReportExportButton
            data={data?.data || []}
            columns={[
              { header: 'Backorder ID', accessor: (r: BackorderDto) => r.id },
              { header: 'Order Number', accessor: (r: BackorderDto) => r.order?.order_number || '' },
              { header: 'Order ID', accessor: (r: BackorderDto) => r.order?.id || '' },
              { header: 'Product Name', accessor: (r: BackorderDto) => r.product?.name || '' },
              { header: 'SKU', accessor: (r: BackorderDto) => r.product?.sku || '' },
              { header: 'Distributor', accessor: (r: BackorderDto) => r.distributor?.business_name || '' },
              { header: 'Total Quantity', accessor: (r: BackorderDto) => r.quantity },
              { header: 'Resolved Quantity', accessor: (r: BackorderDto) => r.resolved_quantity },
              { header: 'Pending Quantity', accessor: (r: BackorderDto) => r.quantity - r.resolved_quantity },
              { header: 'Status', accessor: (r: BackorderDto) => r.status },
            ]}
            filename={'backorders-list-' + new Date().toISOString().split('T')[0]}
            disabled={isLoading || !data?.data?.length}
            label="Export Backorders CSV"
          />
        </div>

        {(data?.data?.length || 0) > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="lg:col-span-2">
              <HorizontalBarChartCard
                title="Pending Backorder Units by Product"
                subtitle="Current page"
                isLoading={isLoading}
                items={[...(data?.data || [])]
                  .map((b) => ({
                    label: b.product?.name || b.product?.sku || 'Unknown Product',
                    value: Math.max(0, Number(b.quantity) - Number(b.resolved_quantity)),
                  }))
                  .sort((a, b) => b.value - a.value)}
              />
            </div>
            <DonutSummaryCard
              title="Backorder Fulfillment Mix"
              centerLabel="Requested"
              centerValue={(data?.data || [])
                .reduce((s, b) => s + Number(b.quantity || 0), 0)
                .toLocaleString('en-IN')}
              isLoading={isLoading}
              segments={[
                {
                  label: 'Resolved',
                  value: (data?.data || []).reduce((s, b) => s + Number(b.resolved_quantity || 0), 0),
                  color: '#10B981',
                },
                {
                  label: 'Pending',
                  value: (data?.data || []).reduce(
                    (s, b) => s + Math.max(0, Number(b.quantity || 0) - Number(b.resolved_quantity || 0)),
                    0,
                  ),
                  color: '#F59E0B',
                },
              ]}
            />
          </div>
        )}

        <DataTable
          columns={columns}
          data={data}
          isLoading={isLoading || isPending}
          isFetching={isFetching}
          isError={isError}
          error={error as Error | null}
          onRetry={refetch}
          onRefresh={refetch}
          searchQuery={queryState.search || ''}
          onSearchChange={setSearch}
          searchPlaceholder="Search product, distributor, salesman..."
          filters={
            <Select
              value={statusValue}
              onValueChange={(val) =>
                setFilter('status', !val || val === 'all' ? undefined : String(val))
              }
            >
              <SelectTrigger className="h-8 w-[170px] bg-background text-xs">
                <SelectValue placeholder="All Statuses">{statusLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="PARTIALLY_ALLOCATED">Partially Allocated</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          }
          hasActiveFilters={hasActiveFilters}
          onResetFilters={() => resetFilters()}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />

        <BackorderDetailsDrawer
          backorderId={selectedBackorder?.id || null}
          isOpen={!!selectedBackorder}
          onClose={() => setSelectedBackorder(null)}
        />

        <ResolveBackorderDialog
          backorder={resolvingBackorder}
          isOpen={!!resolvingBackorder}
          onClose={() => setResolvingBackorder(null)}
        />
      </div>
    </AppLayout>
  );
}

export default function BackordersPage() {
  return (
    <RoleGuard requiredPermission="backorders:view">
      <Suspense
        fallback={
          <AppLayout>
            <div className="space-y-4 p-6">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-64 w-full rounded-lg" />
            </div>
          </AppLayout>
        }
      >
        <BackordersPageContent />
      </Suspense>
    </RoleGuard>
  );
}
