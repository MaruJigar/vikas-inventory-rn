'use client';

import { PERMISSIONS } from '@/config/permissions';
import { Suspense, useState, useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { DataTable } from '@/components/data-table/DataTable';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus } from 'lucide-react';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useShopsQuery } from '@/hooks/shops/useShopsQuery';
import { useManufacturerShopsQuery } from '@/hooks/shops/useManufacturerShopsQuery';
import { getShopsColumns, getManufacturerShopsColumns } from '@/features/shops/shops-columns';
import { ShopDetailsDrawer } from '@/features/shops/components/shop-details-drawer';
import { CreateShopDrawer } from '@/features/shops/components/CreateShopDrawer';
import { EditShopDrawer } from '@/features/shops/components/EditShopDrawer';
import { UploadShopImageDialog } from '@/features/shops/components/UploadShopImageDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ShopDto } from '@/types/api/shop.types';
import { useDeleteShopMutation } from '@/hooks/shops/useDeleteShopMutation';
import { useAuthStore } from '@/store/useAuthStore';
import { canPerform } from '@/lib/auth/guards';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import toast from 'react-hot-toast';

function ShopsPageContent() {
  const { user } = useAuthStore();
  const isManufacturerAdmin = user?.role === 'MANUFACTURER_ADMIN';
  const canCreate = !isManufacturerAdmin && canPerform(user, 'shops', 'create');
  const canEdit = !isManufacturerAdmin && canPerform(user, 'shops', 'update');
  const canDelete = !isManufacturerAdmin && canPerform(user, 'shops', 'delete');

  const [selectedShop, setSelectedShop] = useState<ShopDto | null>(null);
  const [editingShop, setEditingShop] = useState<ShopDto | null>(null);
  const [uploadingShop, setUploadingShop] = useState<ShopDto | null>(null);
  const [deletingShop, setDeletingShop] = useState<ShopDto | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const deleteShopMutation = useDeleteShopMutation();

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

  const shopsQuery = useShopsQuery(apiQueryParams, { enabled: !isManufacturerAdmin });
  const manufacturerShopsQuery = useManufacturerShopsQuery(apiQueryParams, {
    enabled: isManufacturerAdmin,
  });

  const activeQuery = isManufacturerAdmin ? manufacturerShopsQuery : shopsQuery;
  const { data, isLoading, isFetching, isError, error, refetch } = activeQuery;

  const defaultColumns = useMemo(
    () =>
      getShopsColumns({
        onViewDetails: (shop) => setSelectedShop(shop),
        onEdit: (shop) => setEditingShop(shop),
        onUploadImage: (shop) => setUploadingShop(shop),
        onDelete: (shop) => setDeletingShop(shop),
        canEdit,
        canDelete,
        sortBy: queryState.sortBy || 'created_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) => toggleSort(field, field === 'name' ? 'asc' : 'desc'),
      }),
    [canEdit, canDelete, queryState.sortBy, queryState.sortOrder, toggleSort],
  );

  const manufacturerColumns = useMemo(
    () =>
      getManufacturerShopsColumns({
        sortBy: queryState.sortBy || 'created_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) => toggleSort(field, 'asc'),
      }),
    [queryState.sortBy, queryState.sortOrder, toggleSort],
  );

  const columns = isManufacturerAdmin ? manufacturerColumns : defaultColumns;

  const handleDelete = async () => {
    if (!deletingShop) return;
    try {
      await deleteShopMutation.mutateAsync(deletingShop.id);
      setDeletingShop(null);
    } catch {
      toast.error('Failed to delete shop. Please try again.');
    }
  };

  const verificationValue = (queryState.verification_status as string) || 'ALL';
  const verificationLabel =
    verificationValue === 'VERIFIED'
      ? 'Verified'
      : verificationValue === 'PENDING'
        ? 'Pending'
        : verificationValue === 'REJECTED'
          ? 'Rejected'
          : 'All Verification';

  const activeValue = (queryState.is_active as string) || 'ALL';
  const activeLabel =
    activeValue === 'true' ? 'Active' : activeValue === 'false' ? 'Inactive' : 'All Active';

  const hasActiveFilters = Boolean(
    queryState.search ||
      queryState.verification_status ||
      queryState.is_active ||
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
            <h1 className="text-lg font-semibold tracking-tight">Shops</h1>
            <p className="text-xs text-muted-foreground">
              {isManufacturerAdmin ? 'View linked distributor shops.' : 'Manage and view registered shops.'}
            </p>
          </div>
          {canCreate && (
            <Button size="sm" className="h-8 text-xs" onClick={() => setIsCreateOpen(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Create Shop
            </Button>
          )}
        </div>

        <DataTable
          columns={columns as any}
          data={data as any}
          isLoading={isLoading || isPending}
          isFetching={isFetching}
          isError={isError}
          error={error as Error | null}
          onRetry={refetch}
          onRefresh={refetch}
          searchQuery={queryState.search || ''}
          onSearchChange={setSearch}
          searchPlaceholder={
            isManufacturerAdmin
              ? 'Search shop, owner, phone, city...'
              : 'Search shop, owner, phone...'
          }
          filters={
            !isManufacturerAdmin ? (
              <>
                <Select
                  value={verificationValue}
                  onValueChange={(val) =>
                    setFilter('verification_status', !val || val === 'ALL' ? undefined : val)
                  }
                >
                  <SelectTrigger className="h-8 w-[150px] bg-background text-xs">
                    <SelectValue placeholder="Verification Status">{verificationLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Verification</SelectItem>
                    <SelectItem value="VERIFIED">Verified</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={activeValue}
                  onValueChange={(val) =>
                    setFilter('is_active', !val || val === 'ALL' ? undefined : val)
                  }
                >
                  <SelectTrigger className="h-8 w-[130px] bg-background text-xs">
                    <SelectValue placeholder="Active Status">{activeLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Active</SelectItem>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </>
            ) : undefined
          }
          moreFilters={
            !isManufacturerAdmin ? (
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
            ) : undefined
          }
          moreFiltersCount={
            [queryState.startDate, queryState.endDate].filter(Boolean).length
          }
          hasActiveFilters={hasActiveFilters}
          onResetFilters={() => resetFilters()}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />

        {!isManufacturerAdmin && (
          <>
            <ShopDetailsDrawer
              shop={selectedShop}
              isOpen={!!selectedShop}
              onClose={() => setSelectedShop(null)}
            />

            <CreateShopDrawer
              isOpen={isCreateOpen}
              onClose={() => setIsCreateOpen(false)}
            />

            <EditShopDrawer
              shop={editingShop}
              isOpen={!!editingShop}
              onClose={() => setEditingShop(null)}
            />

            <UploadShopImageDialog
              shop={uploadingShop}
              isOpen={!!uploadingShop}
              onClose={() => setUploadingShop(null)}
            />

            <ConfirmDialog
              open={!!deletingShop}
              onOpenChange={(open) => !open && setDeletingShop(null)}
              title="Delete Shop"
              description={`Are you sure you want to delete "${deletingShop?.name}"? This action cannot be undone.`}
              confirmLabel="Delete"
              intent="destructive"
              onConfirm={handleDelete}
              isLoading={deleteShopMutation.isPending}
            />
          </>
        )}
      </div>
    </AppLayout>
  );
}

export default function ShopsPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.SHOPS_VIEW} requiredPermission="shops:view">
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
        <ShopsPageContent />
      </Suspense>
    </RoleGuard>
  );
}
