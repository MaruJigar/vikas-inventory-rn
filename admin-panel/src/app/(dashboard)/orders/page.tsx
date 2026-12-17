'use client';

import { Suspense, useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { DataTable } from '@/components/data-table/DataTable';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useOrdersQuery } from '@/hooks/orders/useOrdersQuery';
import { getOrdersColumns } from '@/features/orders/orders-columns';
import { useAuthStore } from '@/store/useAuthStore';
import { canPerform } from '@/lib/auth/guards';
import { OrderDetailsDrawer } from '@/features/orders/components/order-details-drawer';
import { EditOrderDrawer } from '@/features/orders/components/edit-order-drawer';
import { CancelOrderDialog } from '@/features/orders/components/cancel-order-dialog';
import { UpdateOrderStatusDialog } from '@/features/orders/components/update-order-status-dialog';
import { OrderHistoryDrawer } from '@/features/orders/components/order-history-drawer';
import { OrderFulfillmentLogsDrawer } from '@/features/orders/components/order-fulfillment-logs-drawer';
import { CreatePurchaseOrderDrawer } from '@/features/orders/components/create-purchase-order-drawer';
import { OrderDto } from '@/types/api/order.types';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useGetActiveOrderStatusesQuery } from '@/hooks/orders/useGetActiveOrderStatusesQuery';

function OrdersPageContent() {
  const user = useAuthStore((state) => state.user);
  const canCreate = canPerform(user, 'orders', 'create') && user?.role === 'DISTRIBUTOR_ADMIN';
  const canUpdate = canPerform(user, 'orders', 'update');
  const [selectedOrder, setSelectedOrder] = useState<OrderDto | null>(null);
  const [editingOrder, setEditingOrder] = useState<OrderDto | null>(null);
  const [cancellingOrder, setCancellingOrder] = useState<OrderDto | null>(null);
  const [statusUpdatingOrder, setStatusUpdatingOrder] = useState<{
    order: OrderDto;
    preSelectedStatus?: string;
  } | null>(null);
  const [discountPromptOrder, setDiscountPromptOrder] = useState<{
    order: OrderDto;
    preSelectedStatus?: string;
  } | null>(null);
  const [historyOrder, setHistoryOrder] = useState<OrderDto | null>(null);
  const [fulfillmentOrder, setFulfillmentOrder] = useState<OrderDto | null>(null);
  const [isCreatePOOpen, setIsCreatePOOpen] = useState(false);

  const { data: activeStatuses, isLoading: isLoadingStatuses } = useGetActiveOrderStatusesQuery();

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

  const effectiveStatus = (queryState.status as string) || activeStatuses?.[0]?.id;

  const apiQueryParams = useMemo(() => {
    const raw = queryState as Record<string, unknown>;
    const params: Record<string, string | number | boolean | undefined> = {
      ...queryState,
      status: effectiveStatus,
    };
    if (typeof raw.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate)) {
      params.startDate = new Date(`${raw.startDate}T00:00:00.000+05:30`).toISOString();
    }
    if (typeof raw.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.endDate)) {
      params.endDate = new Date(`${raw.endDate}T23:59:59.999+05:30`).toISOString();
    }
    return params;
  }, [queryState, effectiveStatus]);

  // Wait for active statuses before querying orders so we avoid a duplicate initial request
  const { data, isLoading, isFetching, isError, error, refetch } = useOrdersQuery(apiQueryParams, {
    enabled: Boolean(effectiveStatus) || !isLoadingStatuses,
  });

  const columns = useMemo(
    () =>
      getOrdersColumns({
        userRole: user?.role,
        canUpdate,
        activeStatuses: activeStatuses || [],
        onViewDetails: (order) => setSelectedOrder(order),
        onEdit: (order) => setEditingOrder(order),
        onCancel: (order) => setCancellingOrder(order),
        onUpdateStatus: (order, preSelectedStatus) => {
          const statusStr = typeof order.status === 'object' ? (order.status as any)?.name : order.status;
          const currentStatusIndex = activeStatuses?.findIndex((s) => s.name === statusStr);

          if (user?.role === 'MANUFACTURER_ADMIN' && currentStatusIndex === 0) {
            setDiscountPromptOrder({ order, preSelectedStatus });
          } else {
            setStatusUpdatingOrder({ order, preSelectedStatus });
          }
        },
        onViewHistory: (order) => setHistoryOrder(order),
        onViewFulfillmentLogs: (order) => setFulfillmentOrder(order),
        sortBy: queryState.sortBy || 'created_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) =>
          toggleSort(field, field === 'order_number' ? 'asc' : 'desc'),
      }),
    [user?.role, canUpdate, activeStatuses, queryState.sortBy, queryState.sortOrder, toggleSort]
  );

  const hasActiveFilters = Boolean(
    queryState.search ||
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
            <h1 className="text-lg font-semibold tracking-tight">Orders</h1>
            <p className="text-xs text-muted-foreground">
              Manage and view your B2B orders.
            </p>
          </div>

          {canCreate && (
            <Button size="sm" className="h-8 text-xs" onClick={() => setIsCreatePOOpen(true)}>
              <PlusCircle className="mr-1 h-3.5 w-3.5" />
              Create Purchase Order
            </Button>
          )}
        </div>

        {isLoadingStatuses ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          <Tabs
            value={effectiveStatus || ''}
            onValueChange={(val) => setFilter('status', val || undefined)}
            className="w-full"
          >
            <TabsList className="w-full justify-start h-auto flex-wrap">
              {activeStatuses?.map((status) => (
                <TabsTrigger key={status.id} value={status.id} className="flex-1 min-w-[120px]">
                  {status.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}

        <DataTable
          columns={columns}
          data={data}
          isLoading={isLoading || isLoadingStatuses || isPending}
          isFetching={isFetching}
          isError={isError}
          error={error as Error | null}
          onRetry={refetch}
          onRefresh={refetch}
          initialColumnVisibility={{
            gross_order_amount: false,
            total_gst_amount: false,
          }}
          searchQuery={queryState.search || ''}
          onSearchChange={setSearch}
          searchPlaceholder="Search order, shop, salesman, distributor..."
          moreFilters={
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Order Date:</span>
              <Input
                type="date"
                aria-label="Order from date"
                className="h-8 w-auto bg-background text-xs"
                value={(queryState.startDate as string) || ''}
                onChange={(e) => setFilter('startDate', e.target.value || undefined)}
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                aria-label="Order to date"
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
          onResetFilters={() => resetFilters(['limit', 'status'])}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />

        <AlertDialog
          open={!!discountPromptOrder}
          onOpenChange={(open) => !open && setDiscountPromptOrder(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Add Discounts?</AlertDialogTitle>
              <AlertDialogDescription>
                Do you want to add discounts to this order before processing it?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                onClick={() => {
                  const payload = discountPromptOrder;
                  setDiscountPromptOrder(null);
                  if (payload) setStatusUpdatingOrder(payload);
                }}
              >
                No, just update status
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  const payload = discountPromptOrder;
                  setDiscountPromptOrder(null);
                  if (payload) setEditingOrder(payload.order);
                }}
              >
                Yes, add discounts
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <OrderDetailsDrawer
          orderId={selectedOrder?.id || null}
          isOpen={!!selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />

        <EditOrderDrawer
          orderId={editingOrder?.id || null}
          isOpen={!!editingOrder}
          onClose={() => setEditingOrder(null)}
        />

        <CancelOrderDialog
          order={cancellingOrder}
          isOpen={!!cancellingOrder}
          onClose={() => setCancellingOrder(null)}
        />

        <UpdateOrderStatusDialog
          order={statusUpdatingOrder?.order || null}
          preSelectedStatus={statusUpdatingOrder?.preSelectedStatus}
          isOpen={!!statusUpdatingOrder}
          onClose={() => setStatusUpdatingOrder(null)}
        />

        <OrderHistoryDrawer
          order={historyOrder}
          isOpen={!!historyOrder}
          onClose={() => setHistoryOrder(null)}
        />

        <OrderFulfillmentLogsDrawer
          order={fulfillmentOrder}
          isOpen={!!fulfillmentOrder}
          onClose={() => setFulfillmentOrder(null)}
        />

        {user?.role === 'DISTRIBUTOR_ADMIN' && isCreatePOOpen && (
          <CreatePurchaseOrderDrawer
            isOpen={isCreatePOOpen}
            initialItems={[]}
            onClose={() => setIsCreatePOOpen(false)}
          />
        )}
      </div>
    </AppLayout>
  );
}

export default function OrdersPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.ORDERS_VIEW} requiredPermission="orders:view">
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
        <OrdersPageContent />
      </Suspense>
    </RoleGuard>
  );
}
