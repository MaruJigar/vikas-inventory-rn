'use client';

import { Suspense, useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { DataTable } from '@/components/data-table/DataTable';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useGetCategories, useDeleteCategoryMutation } from '@/hooks/categories/useCategories';
import { getCategoryColumns } from '@/features/categories/categories-columns';
import { CreateCategoryDrawer } from '@/features/categories/CreateCategoryDrawer';
import { EditCategoryDrawer } from '@/features/categories/EditCategoryDrawer';
import { CategoryDetailsDrawer } from '@/features/categories/components/CategoryDetailsDrawer';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { CategoryDto } from '@/types/api/product.types';
import { useAuthStore } from '@/store/useAuthStore';
import { canPerform } from '@/lib/auth/guards';

function ProductCategoriesContent() {
  const user = useAuthStore((s) => s.user);
  const canCreate = canPerform(user, 'product_categories', 'create');
  const canEdit = canPerform(user, 'product_categories', 'update');
  const canDelete = canPerform(user, 'product_categories', 'delete');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryDto | null>(null);
  const [viewingCategory, setViewingCategory] = useState<CategoryDto | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<CategoryDto | null>(null);

  const {
    queryState,
    isPending,
    setPage,
    setLimit,
    setSearch,
    toggleSort,
    resetFilters,
  } = useDataTable();

  const { data, isLoading, isFetching, isError, error, refetch } = useGetCategories(queryState);
  const deleteMutation = useDeleteCategoryMutation();

  const handleDelete = () => {
    if (!deletingCategory) return;
    deleteMutation.mutate(deletingCategory.id, {
      onSuccess: () => setDeletingCategory(null),
    });
  };

  const columns = useMemo(
    () =>
      getCategoryColumns({
        onViewDetails: (cat) => setViewingCategory(cat),
        onEdit: (cat) => setEditingCategory(cat),
        onDelete: (cat) => setDeletingCategory(cat),
        canEdit,
        canDelete,
        sortBy: queryState.sortBy || 'created_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) => toggleSort(field, field === 'name' ? 'asc' : 'desc'),
      }),
    [canEdit, canDelete, queryState.sortBy, queryState.sortOrder, toggleSort]
  );

  const hasActiveFilters = Boolean(queryState.search || queryState.sortBy || queryState.sortOrder);

  return (
    <AppLayout>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Product Categories</h1>
            <p className="text-xs text-muted-foreground">
              Manage and organize product categories across the catalog.
            </p>
          </div>
          {canCreate && (
            <Button size="sm" className="h-8 text-xs" onClick={() => setIsCreateOpen(true)} id="categories-create-btn">
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add Category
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
          searchPlaceholder="Search categories..."
          hasActiveFilters={hasActiveFilters}
          onResetFilters={() => resetFilters()}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />

        <CategoryDetailsDrawer
          category={viewingCategory}
          isOpen={!!viewingCategory}
          onClose={() => setViewingCategory(null)}
        />

        <CreateCategoryDrawer
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
        />

        <EditCategoryDrawer
          category={editingCategory}
          open={!!editingCategory}
          onOpenChange={(open) => !open && setEditingCategory(null)}
        />

        <ConfirmDialog
          open={!!deletingCategory}
          onOpenChange={(open) => !open && setDeletingCategory(null)}
          title="Delete Category"
          description={`Are you sure you want to delete "${deletingCategory?.name}"? If products are currently assigned to this category, deletion will be blocked.`}
          confirmLabel="Delete"
          intent="destructive"
          isLoading={deleteMutation.isPending}
          onConfirm={handleDelete}
        />
      </div>
    </AppLayout>
  );
}

export default function ProductCategoriesPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.PRODUCT_CATEGORIES_VIEW} requiredPermission="product_categories:view">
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
        <ProductCategoriesContent />
      </Suspense>
    </RoleGuard>
  );
}
