'use client';

import { Suspense, useState, useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/data-table/DataTable';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useApprovalsQuery } from '@/hooks/approvals/useApprovalsQuery';
import { getApprovalColumns } from '@/features/approvals/components/approvals-columns';
import { ApprovalDetailsDrawer } from '@/features/approvals/components/approval-details-drawer';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function ApprovalsPageContent() {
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

  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedApprovalId, setSelectedApprovalId] = useState<string | null>(null);

  // Default to PENDING_APPROVAL unless user explicitly chose 'ALL' or another status
  const statusSelectValue = (queryState.status as string) || 'PENDING_APPROVAL';

  const apiQueryParams = useMemo(() => {
    const params: Record<string, any> = {
      ...queryState,
      status: statusSelectValue === 'ALL' ? '' : statusSelectValue,
    };
    if (typeof params.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.startDate)) {
      params.startDate = new Date(`${params.startDate}T00:00:00.000+05:30`).toISOString();
    }
    if (typeof params.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.endDate)) {
      params.endDate = new Date(`${params.endDate}T23:59:59.999+05:30`).toISOString();
    }
    return params;
  }, [queryState, statusSelectValue]);

  const { data, isLoading, isFetching, isError, error, refetch } = useApprovalsQuery(apiQueryParams);

  const handleReview = (id: string) => {
    setSelectedApprovalId(id);
    setReviewDialogOpen(true);
  };

  const columns = useMemo(
    () =>
      getApprovalColumns({
        onReview: handleReview,
        sortBy: queryState.sortBy || 'created_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) => toggleSort(field, field === 'request_type' ? 'asc' : 'desc'),
      }),
    [queryState.sortBy, queryState.sortOrder, toggleSort]
  );

  const statusLabel =
    statusSelectValue === 'APPROVED'
      ? 'Approved'
      : statusSelectValue === 'REJECTED'
        ? 'Rejected'
        : statusSelectValue === 'ALL'
          ? 'All Statuses'
          : 'Pending';

  const hasActiveFilters = Boolean(
    queryState.search ||
      (queryState.status && queryState.status !== 'PENDING_APPROVAL') ||
      queryState.startDate ||
      queryState.endDate ||
      queryState.sortBy ||
      queryState.sortOrder
  );

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Approvals</h1>
        <p className="text-xs text-muted-foreground">
          Manage and review system approval requests.
        </p>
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
        searchPlaceholder="Search requester or request type..."
        filters={
            <Select
              value={statusSelectValue}
              onValueChange={(val) =>
                setFilter('status', !val || val === 'PENDING_APPROVAL' ? undefined : val)
              }
            >
              <SelectTrigger className="h-8 w-[160px] bg-background text-xs">
                <SelectValue placeholder="Filter by status">{statusLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PENDING_APPROVAL">Pending</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="ALL">All Statuses</SelectItem>
              </SelectContent>
            </Select>
        }
        moreFilters={
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Submitted:</span>
            <Input
              type="date"
              aria-label="Submitted from date"
              className="h-8 w-auto bg-background text-xs"
              value={(queryState.startDate as string) || ''}
              onChange={(e) => setFilter('startDate', e.target.value || undefined)}
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              aria-label="Submitted to date"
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

      <ApprovalDetailsDrawer
        isOpen={reviewDialogOpen}
        onClose={() => setReviewDialogOpen(false)}
        approvalId={reviewDialogOpen ? selectedApprovalId : null}
      />
    </div>
  );
}

export default function ApprovalsPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.APPROVALS_VIEW} requiredPermission="approvals:view">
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
        <AppLayout>
          <ApprovalsPageContent />
        </AppLayout>
      </Suspense>
    </RoleGuard>
  );
}
