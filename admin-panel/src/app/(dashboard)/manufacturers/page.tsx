'use client';

import { useState, Suspense, useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTable } from '@/components/data-table/DataTable';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useManufacturersQuery } from '@/hooks/manufacturers/useManufacturersQuery';
import { getManufacturersColumns } from '@/features/manufacturers/manufacturers-columns';
import { ManufacturerDetailsDrawer } from '@/features/manufacturers/components/ManufacturerDetailsDrawer';
import { CreateManufacturerDrawer } from '@/features/manufacturers/components/CreateManufacturerDrawer';
import { EditManufacturerDrawer } from '@/features/manufacturers/components/EditManufacturerDrawer';
import { ManufacturerDto } from '@/types/api/manufacturer.types';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useDeleteManufacturerMutation } from '@/hooks/manufacturers/useDeleteManufacturerMutation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function ManufacturersPageContent() {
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

  const [selectedManufacturer, setSelectedManufacturer] = useState<ManufacturerDto | null>(null);
  const [editingManufacturerId, setEditingManufacturerId] = useState<string | null>(null);
  const [deletingManufacturer, setDeletingManufacturer] = useState<ManufacturerDto | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const statusFilter = (queryState.status as string) || 'all';

  const { data: response, isLoading, isFetching, isError, error, refetch } = useManufacturersQuery(
    queryState
  );
  const { mutate: deleteManufacturer, isPending: isDeleting } = useDeleteManufacturerMutation();

  const columns = useMemo(
    () =>
      getManufacturersColumns({
        onViewDetails: (manufacturer) => setSelectedManufacturer(manufacturer),
        onEdit: (manufacturer) => setEditingManufacturerId(manufacturer.id),
        onDelete: (manufacturer) => setDeletingManufacturer(manufacturer),
        sortBy: queryState.sortBy || 'created_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) => toggleSort(field, field === 'company_name' ? 'asc' : 'desc'),
      }),
    [queryState.sortBy, queryState.sortOrder, toggleSort]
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
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Manufacturers</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage and view registered manufacturers.
            </p>
          </div>
          <Button size="sm" onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Create Manufacturer
          </Button>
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
          searchPlaceholder="Search company, contact, phone, email..."
          filters={
            <Select
              value={statusFilter}
              onValueChange={(val) =>
                setFilter('status', !val || val === 'all' ? undefined : val)
              }
            >
              <SelectTrigger className="h-9 w-[160px] bg-background">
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

        <ManufacturerDetailsDrawer
          manufacturerId={selectedManufacturer?.id}
          isOpen={!!selectedManufacturer}
          onClose={() => setSelectedManufacturer(null)}
        />

        <CreateManufacturerDrawer
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
        />

        <EditManufacturerDrawer
          manufacturerId={editingManufacturerId}
          isOpen={!!editingManufacturerId}
          onClose={() => setEditingManufacturerId(null)}
        />

        <ConfirmDialog
          open={!!deletingManufacturer}
          onOpenChange={(open) => !open && setDeletingManufacturer(null)}
          title="Delete Manufacturer"
          description={`Are you sure you want to delete "${deletingManufacturer?.company_name}"? This action will remove the manufacturer and associated user account from active records.`}
          confirmLabel="Delete"
          intent="destructive"
          isLoading={isDeleting}
          onConfirm={() => {
            if (!deletingManufacturer) return;
            deleteManufacturer(deletingManufacturer.id, {
              onSuccess: () => setDeletingManufacturer(null),
            });
          }}
        />
      </div>
    </AppLayout>
  );
}

export default function ManufacturersPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.MANUFACTURERS_VIEW}>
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
        <ManufacturersPageContent />
      </Suspense>
    </RoleGuard>
  );
}
