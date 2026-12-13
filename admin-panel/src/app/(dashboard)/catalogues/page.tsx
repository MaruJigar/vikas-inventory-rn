'use client';

import { useState, Suspense, useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTable } from '@/components/data-table/DataTable';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useCataloguesQuery } from '@/hooks/catalogues/useCataloguesQuery';
import { useDeleteCatalogueMutation } from '@/hooks/catalogues/useDeleteCatalogueMutation';
import { getCataloguesColumns } from '@/features/catalogues/catalogues-columns';
import { UploadCatalogueDialog } from '@/features/catalogues/components/UploadCatalogueDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ManufacturerCatalogueItemDto } from '@/types/api/catalogue.types';
import { catalogueService } from '@/services/catalogue.service';
import { useAuthStore } from '@/store/useAuthStore';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { Button } from '@/components/ui/button';
import { Upload } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function CataloguesPageContent() {
  const { user } = useAuthStore();
  const {
    queryState,
    isPending,
    setPage,
    setLimit,
    setSearch,
    setFilter,
    resetFilters,
  } = useDataTable();

  const [uploadItem, setUploadItem] = useState<{
    item: ManufacturerCatalogueItemDto;
    isReplace: boolean;
  } | null>(null);
  const [deletingItem, setDeletingItem] = useState<ManufacturerCatalogueItemDto | null>(null);

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isManufacturerAdmin = user?.role === 'MANUFACTURER_ADMIN';
  const canManage = isSuperAdmin || isManufacturerAdmin;

  const statusFilter = (queryState.status as string) || 'all';

  const { data: response, isLoading, isFetching, isError, error, refetch } = useCataloguesQuery(
    queryState
  );
  const deleteMutation = useDeleteCatalogueMutation();

  const handleDeleteConfirm = async () => {
    if (!deletingItem) return;
    try {
      await deleteMutation.mutateAsync(deletingItem.manufacturer_id);
      setDeletingItem(null);
    } catch {
      // Handled in mutation onError toast
    }
  };

  const handleDownload = (item: ManufacturerCatalogueItemDto) => {
    catalogueService.downloadPdf(
      item.manufacturer_id,
      item.catalogue?.original_filename,
    );
  };

  const columns = useMemo(
    () =>
      getCataloguesColumns({
        onDownload: handleDownload,
        onUpload: (item) => setUploadItem({ item, isReplace: false }),
        onReplace: (item) => setUploadItem({ item, isReplace: true }),
        onDelete: (item) => setDeletingItem(item),
        canManage,
      }),
    [canManage],
  );

  const singleRow = response?.data?.[0];
  const showTopUploadButton =
    isManufacturerAdmin && singleRow && !singleRow.has_catalogue;

  const statusLabel =
    statusFilter === 'uploaded'
      ? 'Catalogue Uploaded'
      : statusFilter === 'not_uploaded'
        ? 'No Catalogue'
        : 'All Catalogues';

  const hasActiveFilters = Boolean(queryState.search || queryState.status);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Manufacturer Catalogues
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage, upload, and download PDF product catalogues for manufacturers.
            </p>
          </div>
          {showTopUploadButton && (
            <Button
              size="sm"
              onClick={() =>
                setUploadItem({ item: singleRow, isReplace: false })
              }
              className="gap-1.5"
            >
              <Upload className="w-4 h-4" />
              Upload Catalogue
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
          searchPlaceholder="Search manufacturer, contact, filename..."
          filters={
            <Select
              value={statusFilter}
              onValueChange={(val) =>
                setFilter('status', !val || val === 'all' ? undefined : val)
              }
            >
              <SelectTrigger className="h-9 w-[190px] bg-background">
                <SelectValue placeholder="All Catalogues">{statusLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Catalogues</SelectItem>
                <SelectItem value="uploaded">Catalogue Uploaded</SelectItem>
                <SelectItem value="not_uploaded">No Catalogue</SelectItem>
              </SelectContent>
            </Select>
          }
          hasActiveFilters={hasActiveFilters}
          onResetFilters={() => resetFilters()}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />

        <UploadCatalogueDialog
          isOpen={!!uploadItem}
          onClose={() => setUploadItem(null)}
          manufacturerId={uploadItem?.item.manufacturer_id}
          companyName={uploadItem?.item.company_name}
          isReplace={uploadItem?.isReplace}
          existingFilename={uploadItem?.item.catalogue?.original_filename}
        />

        <ConfirmDialog
          open={!!deletingItem}
          onOpenChange={(open) => !open && setDeletingItem(null)}
          title="Delete Catalogue"
          description={`Are you sure you want to delete the product catalogue for "${deletingItem?.company_name}"? The PDF file will be removed and will no longer be accessible.`}
          confirmLabel="Delete"
          intent="destructive"
          isLoading={deleteMutation.isPending}
          onConfirm={handleDeleteConfirm}
        />
      </div>
    </AppLayout>
  );
}

export default function CataloguesPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.CATALOGUES_VIEW}>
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
        <CataloguesPageContent />
      </Suspense>
    </RoleGuard>
  );
}
