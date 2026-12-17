'use client';

import { Suspense, useState, useEffect, useMemo } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { canPerform } from '@/lib/auth/guards';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { DataTable } from '@/components/data-table/DataTable';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus } from 'lucide-react';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useSalesmenQuery } from '@/hooks/salesmen/useSalesmenQuery';
import { getSalesmenColumns } from '@/features/salesmen/salesmen-columns';
import { SalesmanDetailsDrawer } from '@/features/salesmen/components/SalesmanDetailsDrawer';
import { CreateSalesmanDrawer } from '@/features/salesmen/components/CreateSalesmanDrawer';
import { EditSalesmanDrawer } from '@/features/salesmen/components/EditSalesmanDrawer';
import { ReviewSalesmanApprovalDialog } from '@/features/salesmen/components/ReviewSalesmanApprovalDialog';
import { SalesmanDto } from '@/types/api/salesman.types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function SalesmenPageContent() {
  const { user } = useAuthStore();
  const canCreate = canPerform(user, 'salesmen', 'create') && user?.role !== 'MANUFACTURER_ADMIN';
  const canEdit = canPerform(user, 'salesmen', 'update');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const [selectedSalesman, setSelectedSalesman] = useState<SalesmanDto | null>(null);
  const [editingSalesmanId, setEditingSalesmanId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [reviewSalesman, setReviewSalesman] = useState<{
    salesman: SalesmanDto;
    action: 'APPROVE' | 'REJECT';
  } | null>(null);

  const {
    queryState,
    isPending,
    setPage,
    setLimit,
    setSearch,
    setFilter,
    toggleSort,
    resetFilters,
  } = useDataTable();

  const apiQueryParams = useMemo(() => {
    const params = { ...queryState };
    if (typeof params.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.startDate)) {
      params.startDate = new Date(`${params.startDate}T00:00:00.000+05:30`).toISOString();
    }
    if (typeof params.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.endDate)) {
      params.endDate = new Date(`${params.endDate}T23:59:59.999+05:30`).toISOString();
    }
    return params;
  }, [queryState]);

  const { data, isLoading, isFetching, isError, error, refetch } = useSalesmenQuery(
    apiQueryParams
  );

  const columns = useMemo(
    () =>
      getSalesmenColumns({
        onViewDetails: (salesman) => setSelectedSalesman(salesman),
        onEdit: (salesman) => setEditingSalesmanId(salesman.id),
        onReview: (salesman, action) => setReviewSalesman({ salesman, action }),
        canEdit,
        sortBy: queryState.sortBy || 'created_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) => toggleSort(field, field === 'full_name' ? 'asc' : 'desc'),
      }),
    [canEdit, queryState.sortBy, queryState.sortOrder, toggleSort]
  );

  const statusFilter = (queryState.status as string) || 'ALL';
  const statusLabel =
    statusFilter === 'PENDING_APPROVAL'
      ? 'Pending Approval'
      : statusFilter === 'APPROVED'
        ? 'Approved'
        : statusFilter === 'REJECTED'
          ? 'Rejected'
          : 'All Statuses';

  const hasActiveFilters = Boolean(
    queryState.search ||
      queryState.status ||
      queryState.startDate ||
      queryState.endDate ||
      queryState.sortBy ||
      queryState.sortOrder
  );

  return (
    <AppLayout>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Salesmen</h1>
            <p className="text-xs text-muted-foreground">
              Manage and view registered salesmen.
            </p>
          </div>
          {isMounted && canCreate && (
            <Button size="sm" className="h-8 text-xs" onClick={() => setIsCreateOpen(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Create Salesman
            </Button>
          )}
        </div>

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
          searchPlaceholder="Search name, phone or email..."
          filters={
              <Select
                value={statusFilter}
                onValueChange={(val) =>
                  setFilter('status', !val || val === 'ALL' ? undefined : val)
                }
              >
                <SelectTrigger className="h-8 w-[160px] bg-background text-xs">
                  <SelectValue placeholder="All Statuses">{statusLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="PENDING_APPROVAL">Pending Approval</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                </SelectContent>
              </Select>
          }
          moreFilters={
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Created:</span>
              <Input
                type="date"
                aria-label="Created from date"
                className="h-8 w-auto bg-background text-xs"
                value={(queryState.startDate as string) || ''}
                onChange={(e) => setFilter('startDate', e.target.value || undefined)}
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                aria-label="Created to date"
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
          onResetFilters={() => resetFilters()}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />

        <SalesmanDetailsDrawer
          salesmanId={selectedSalesman?.id}
          isOpen={!!selectedSalesman}
          onClose={() => setSelectedSalesman(null)}
        />

        <CreateSalesmanDrawer
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
        />

        <EditSalesmanDrawer
          salesmanId={editingSalesmanId}
          isOpen={!!editingSalesmanId}
          onClose={() => setEditingSalesmanId(null)}
        />

        <ReviewSalesmanApprovalDialog
          salesman={reviewSalesman?.salesman || null}
          action={reviewSalesman?.action || null}
          isOpen={!!reviewSalesman}
          onClose={() => setReviewSalesman(null)}
        />
      </div>
    </AppLayout>
  );
}

export default function SalesmenPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.SALESMEN_VIEW} requiredPermission="salesmen:view">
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
        <SalesmenPageContent />
      </Suspense>
    </RoleGuard>
  );
}
