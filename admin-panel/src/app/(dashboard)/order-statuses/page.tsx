'use client';

import { Suspense, useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { DataTable } from '@/components/data-table/DataTable';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useGetOrderStatuses,
  useUpdateOrderStatusMutation,
} from '@/hooks/order-statuses/useOrderStatuses';
import { getOrderStatusColumns } from '@/features/order-statuses/order-status-columns';
import { CreateOrderStatusDrawer } from '@/features/order-statuses/components/CreateOrderStatusDrawer';
import { EditOrderStatusDrawer } from '@/features/order-statuses/components/EditOrderStatusDrawer';
import { OrderStatusDetailsDrawer } from '@/features/order-statuses/components/OrderStatusDetailsDrawer';
import { OrderStatusDto } from '@/types/api/order-status.types';
import { useAuthStore } from '@/store/useAuthStore';

const ORDER_STATUS_WRITE_ROLES = ['SUPER_ADMIN', 'MANUFACTURER_ADMIN'];

function OrderStatusesContent() {
  const user = useAuthStore((s) => s.user);
  const canManage = Boolean(user?.role && ORDER_STATUS_WRITE_ROLES.includes(user.role));

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState<OrderStatusDto | null>(null);
  const [viewingStatus, setViewingStatus] = useState<OrderStatusDto | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [cancelFilter, setCancelFilter] = useState<'all' | 'yes' | 'no'>('all');

  const { data, isLoading, isFetching, isError, error, refetch } = useGetOrderStatuses();
  const updateMutation = useUpdateOrderStatusMutation();

  const handleToggleActive = (status: OrderStatusDto) => {
    updateMutation.mutate({
      id: status.id,
      data: { isactive: !status.isactive },
    });
  };

  const filteredStatuses = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data.filter((s) => {
      if (activeFilter === 'active' && !s.isactive) return false;
      if (activeFilter === 'inactive' && s.isactive) return false;
      if (cancelFilter === 'yes' && !s.can_cancel_order) return false;
      if (cancelFilter === 'no' && s.can_cancel_order) return false;
      return true;
    });
  }, [data, activeFilter, cancelFilter]);

  const columns = useMemo(
    () =>
      getOrderStatusColumns({
        onViewDetails: (status) => setViewingStatus(status),
        onEdit: (status) => setEditingStatus(status),
        onToggleActive: handleToggleActive,
        canManage,
      }),
    [canManage] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const hasActiveFilters = activeFilter !== 'all' || cancelFilter !== 'all';

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Order Statuses</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Configure order lifecycle progression, sequence order, and flow attributes.
            </p>
          </div>
          {canManage && (
            <Button size="sm" onClick={() => setIsCreateOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add Order Status
            </Button>
          )}
        </div>

        <DataTable
          columns={columns}
          data={filteredStatuses}
          clientSide
          isLoading={isLoading}
          isFetching={isFetching}
          isError={isError}
          error={error as Error}
          onRetry={refetch}
          onRefresh={refetch}
          searchPlaceholder="Search order statuses..."
          filters={
            <>
              <Select
                value={activeFilter}
                onValueChange={(val) =>
                  setActiveFilter((val as 'all' | 'active' | 'inactive') || 'all')
                }
              >
                <SelectTrigger className="h-9 w-[140px] bg-background">
                  <SelectValue placeholder="All Status">
                    {activeFilter === 'active'
                      ? 'Active'
                      : activeFilter === 'inactive'
                        ? 'Inactive'
                        : 'All Status'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={cancelFilter}
                onValueChange={(val) =>
                  setCancelFilter((val as 'all' | 'yes' | 'no') || 'all')
                }
              >
                <SelectTrigger className="h-9 w-[150px] bg-background">
                  <SelectValue placeholder="Can Cancel">
                    {cancelFilter === 'yes'
                      ? 'Cancellable: Yes'
                      : cancelFilter === 'no'
                        ? 'Cancellable: No'
                        : 'Cancellable: All'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Cancellable: All</SelectItem>
                  <SelectItem value="yes">Cancellable: Yes</SelectItem>
                  <SelectItem value="no">Cancellable: No</SelectItem>
                </SelectContent>
              </Select>
            </>
          }
          hasActiveFilters={hasActiveFilters}
          onResetFilters={() => {
            setActiveFilter('all');
            setCancelFilter('all');
          }}
        />

        <CreateOrderStatusDrawer
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
        />

        <EditOrderStatusDrawer
          status={editingStatus}
          isOpen={!!editingStatus}
          onClose={() => setEditingStatus(null)}
        />

        <OrderStatusDetailsDrawer
          status={viewingStatus}
          isOpen={!!viewingStatus}
          onClose={() => setViewingStatus(null)}
        />
      </div>
    </AppLayout>
  );
}

function OrderStatusesLoading() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    </AppLayout>
  );
}

export default function OrderStatusesPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.ORDER_STATUSES_VIEW}>
      <Suspense fallback={<OrderStatusesLoading />}>
        <OrderStatusesContent />
      </Suspense>
    </RoleGuard>
  );
}
