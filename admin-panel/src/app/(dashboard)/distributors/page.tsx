'use client';

import { Suspense, useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTable } from '@/components/data-table/DataTable';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useDistributorsQuery } from '@/hooks/distributors/useDistributorsQuery';
import { getDistributorsColumns } from '@/features/distributors/distributors-columns';
import { DistributorDetailsDrawer } from '@/features/distributors/components/DistributorDetailsDrawer';
import { CreateDistributorDrawer } from '@/features/distributors/components/CreateDistributorDrawer';
import { EditDistributorDrawer } from '@/features/distributors/components/EditDistributorDrawer';
import { DistributorDto } from '@/types/api/distributor.types';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { canPerform } from '@/lib/auth/guards';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useDeleteDistributorMutation } from '@/hooks/distributors/useDeleteDistributorMutation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function DistributorsPageContent() {
  const user = useAuthStore((s) => s.user);
  const canCreate = canPerform(user, 'distributors', 'create');
  const canEdit = canPerform(user, 'distributors', 'update');
  const canDelete = canPerform(user, 'distributors', 'delete');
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

  const [selectedDistributor, setSelectedDistributor] = useState<DistributorDto | null>(null);
  const [editingDistributorId, setEditingDistributorId] = useState<string | null>(null);
  const [deletingDistributor, setDeletingDistributor] = useState<DistributorDto | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const statusFilter = (queryState.status as string) || 'all';

  const { data: response, isLoading, isFetching, isError, error, refetch } = useDistributorsQuery(
    queryState
  );
  const { mutate: deleteDistributor, isPending: isDeleting } = useDeleteDistributorMutation();

  const columns = useMemo(
    () =>
      getDistributorsColumns({
        onViewDetails: (distributor) => setSelectedDistributor(distributor),
        onEdit: (distributor) => setEditingDistributorId(distributor.id),
        onDelete: (distributor) => setDeletingDistributor(distributor),
        canEdit,
        canDelete,
        sortBy: queryState.sortBy || 'created_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) => toggleSort(field, field === 'business_name' ? 'asc' : 'desc'),
      }),
    [canEdit, canDelete, queryState.sortBy, queryState.sortOrder, toggleSort]
  );

  const hasActiveFilters = Boolean(
    queryState.search || queryState.status || queryState.sortBy || queryState.sortOrder
  );

  const statusLabel =
    statusFilter === 'active'
      ? 'Active'
      : statusFilter === 'inactive'
        ? 'Inactive'
        : 'All Status';

  return (
    <AppLayout>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Distributors</h1>
            <p className="text-xs text-muted-foreground">Manage your distributor network</p>
          </div>
          {canCreate && (
            <Button size="sm" onClick={() => setIsCreateOpen(true)} className="h-8 text-xs gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              Add Distributor
            </Button>
          )}
        </div>

        <DataTable
          columns={columns}
          data={response}
          isLoading={isLoading || isPending}
          isFetching={isFetching}
          isError={isError}
          error={error as Error | null}
          onRetry={refetch}
          onRefresh={refetch}
          searchQuery={queryState.search || ''}
          onSearchChange={setSearch}
          searchPlaceholder="Search business, owner, email, phone..."
          filters={
            <Select
              value={statusFilter}
              onValueChange={(val) =>
                setFilter('status', !val || val === 'all' ? undefined : val)
              }
            >
              <SelectTrigger className="h-8 w-[160px] bg-background text-xs">
                <SelectValue placeholder="All Status">{statusLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          }
          hasActiveFilters={hasActiveFilters}
          onResetFilters={() => resetFilters()}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />

        <DistributorDetailsDrawer
          distributor={selectedDistributor}
          isOpen={!!selectedDistributor}
          onClose={() => setSelectedDistributor(null)}
        />

        <CreateDistributorDrawer
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
        />

        <EditDistributorDrawer
          distributorId={editingDistributorId}
          isOpen={!!editingDistributorId}
          onClose={() => setEditingDistributorId(null)}
        />

        <ConfirmDialog
          open={!!deletingDistributor}
          onOpenChange={(open) => !open && setDeletingDistributor(null)}
          title="Delete Distributor"
          description={`Are you sure you want to delete "${deletingDistributor?.business_name}"? This action will remove the distributor and associated user account from active records.`}
          confirmLabel="Delete"
          intent="destructive"
          isLoading={isDeleting}
          onConfirm={() => {
            if (!deletingDistributor) return;
            deleteDistributor(deletingDistributor.id, {
              onSuccess: () => setDeletingDistributor(null),
            });
          }}
        />
      </div>
    </AppLayout>
  );
}

export default function DistributorsPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.DISTRIBUTORS_VIEW} requiredPermission="distributors:view">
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
        <DistributorsPageContent />
      </Suspense>
    </RoleGuard>
  );
}
