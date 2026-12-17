'use client';

import { Suspense, useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { DataTable } from '@/components/data-table/DataTable';
import { Skeleton } from '@/components/ui/skeleton';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useProductsQuery } from '@/hooks/products/useProductsQuery';
import { getProductColumns } from '@/features/products/products-columns';
import { ProductFilters, ProductMoreFilters } from '@/features/products/ProductFilters';
import { useAuthStore } from '@/store/useAuthStore';
import { canPerform } from '@/lib/auth/guards';
import { CreateProductDrawer } from '@/features/products/CreateProductDrawer';
import { EditProductDrawer } from '@/features/products/EditProductDrawer';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useDeleteProductMutation } from '@/hooks/products/useDeleteProductMutation';
import { Button } from '@/components/ui/button';
import { ProductDto } from '@/types/api/product.types';
import { Plus } from 'lucide-react';

function ProductsPageContent() {
  const user = useAuthStore((s) => s.user);
  const [createOpen, setCreateOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<ProductDto | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<ProductDto | null>(null);
  const canCreate = canPerform(user, 'products', 'create');
  const canEdit = canPerform(user, 'products', 'update');
  const canDelete = canPerform(user, 'products', 'delete');

  const deleteMutation = useDeleteProductMutation();

  const {
    queryState,
    isPending,
    setPage,
    setLimit,
    setSearch,
    setSort,
    setFilter,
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

    if (params.minMrp !== undefined && (params.minMrp === '' || isNaN(Number(params.minMrp)))) {
      delete params.minMrp;
    }
    if (params.maxMrp !== undefined && (params.maxMrp === '' || isNaN(Number(params.maxMrp)))) {
      delete params.maxMrp;
    }

    if (String(params.own_products_only) === 'true') {
      params.own_products_only = true;
    } else if (params.own_products_only !== true) {
      delete params.own_products_only;
    }

    return params;
  }, [queryState]);

  const { data, isLoading, isFetching, isError, error, refetch } = useProductsQuery(apiQueryParams);

  const handleHeaderSort = (field: string) => {
    const currentSortBy = queryState.sortBy || 'created_at';
    const currentSortOrder = queryState.sortOrder || 'desc';

    if (currentSortBy === field) {
      setSort(field, currentSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      const defaultOrder = field === 'created_at' || field === 'mrp' ? 'desc' : 'asc';
      setSort(field, defaultOrder);
    }
  };

  const handleClearFilters = () => {
    resetFilters();
  };

  const hasActiveFilters = Boolean(
    queryState.search ||
      queryState.category_id ||
      queryState.minMrp ||
      queryState.maxMrp ||
      queryState.startDate ||
      queryState.endDate ||
      String(queryState.own_products_only) === 'true' ||
      queryState.sortBy ||
      queryState.sortOrder
  );

  const moreFiltersCount = [
    queryState.minMrp,
    queryState.maxMrp,
    queryState.startDate,
    queryState.endDate,
    String(queryState.own_products_only) === 'true' ? 'true' : undefined,
  ].filter(Boolean).length;

  const columns = useMemo(
    () =>
      getProductColumns({
        onEdit: (product) => setEditProduct(product),
        onDelete: (product) => setDeletingProduct(product),
        canEdit,
        canDelete,
        sortBy: queryState.sortBy || 'created_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: handleHeaderSort,
      }),
    [canEdit, canDelete, queryState.sortBy, queryState.sortOrder] // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <AppLayout>
      <div className="space-y-3">
        {/* Compact Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight">Products</h1>
            <p className="text-xs text-muted-foreground hidden sm:inline">
              Manage the product catalog.
            </p>
          </div>
          {canCreate && (
            <Button size="sm" className="h-8 text-xs" onClick={() => setCreateOpen(true)} id="products-create-btn">
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Product
            </Button>
          )}
        </div>

        {/* DataTable with integrated Toolbar (Search, Filters, Sort, Columns, Refresh) */}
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
          searchPlaceholder="Search name, SKU, HSN..."
          filters={
            <ProductFilters
              categoryId={queryState.category_id as string | undefined}
              sortBy={queryState.sortBy || 'created_at'}
              sortOrder={queryState.sortOrder || 'desc'}
              onCategoryChange={(val) => setFilter('category_id', val)}
              onSortChange={setSort}
            />
          }
          moreFilters={
            <ProductMoreFilters
              minMrp={queryState.minMrp as string | undefined}
              maxMrp={queryState.maxMrp as string | undefined}
              startDate={queryState.startDate as string | undefined}
              endDate={queryState.endDate as string | undefined}
              ownProductsOnly={String(queryState.own_products_only) === 'true'}
              onMinMrpChange={(val) => setFilter('minMrp', val)}
              onMaxMrpChange={(val) => setFilter('maxMrp', val)}
              onStartDateChange={(val) => setFilter('startDate', val)}
              onEndDateChange={(val) => setFilter('endDate', val)}
              onOwnProductsOnlyChange={(checked) =>
                setFilter('own_products_only', checked ? 'true' : undefined)
              }
            />
          }
          moreFiltersCount={moreFiltersCount}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleClearFilters}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />

        {/* Create Drawer */}
        <CreateProductDrawer open={createOpen} onOpenChange={setCreateOpen} />

        {/* Edit Drawer */}
        <EditProductDrawer
          open={!!editProduct}
          onOpenChange={(open) => !open && setEditProduct(null)}
          product={editProduct}
        />

        {/* Delete Confirmation */}
        <ConfirmDialog
          open={!!deletingProduct}
          onOpenChange={(open) => !open && setDeletingProduct(null)}
          title="Delete Product"
          description={`Are you sure you want to delete "${deletingProduct?.name}"? This action cannot be undone.`}
          confirmLabel="Delete"
          intent="destructive"
          isLoading={deleteMutation.isPending}
          onConfirm={() => {
            if (!deletingProduct) return;
            deleteMutation.mutate(deletingProduct.id, {
              onSuccess: () => setDeletingProduct(null),
            });
          }}
        />
      </div>
    </AppLayout>
  );
}

export default function ProductsPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.PRODUCTS_VIEW} requiredPermission="products:view">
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
        <ProductsPageContent />
      </Suspense>
    </RoleGuard>
  );
}
