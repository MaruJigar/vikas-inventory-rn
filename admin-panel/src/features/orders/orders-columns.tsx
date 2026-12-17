import { ColumnDef } from '@tanstack/react-table';
import { OrderDto } from '@/types/api/order.types';
import { formatDate } from '@/lib/utils';
import {
  Eye,
  MoreHorizontal,
  Edit,
  XCircle,
  ArrowRightLeft,
  History,
  ClipboardList,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { OrderStatusBadge } from './components/order-status-badge';
import { UserRole } from '@/store/useAuthStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface OrdersColumnsProps {
  userRole: UserRole | undefined;
  canUpdate?: boolean;
  activeStatuses: any[];
  onViewDetails: (order: OrderDto) => void;
  onEdit: (order: OrderDto) => void;
  onCancel: (order: OrderDto) => void;
  onUpdateStatus: (order: OrderDto, preSelectedStatus?: string) => void;
  onViewHistory: (order: OrderDto) => void;
  onViewFulfillmentLogs: (order: OrderDto) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getOrdersColumns = ({
  userRole,
  canUpdate = true,
  activeStatuses,
  onViewDetails,
  onEdit,
  onCancel,
  onUpdateStatus,
  onViewHistory,
  onViewFulfillmentLogs,
  sortBy,
  sortOrder,
  onSort,
}: OrdersColumnsProps): ColumnDef<OrderDto>[] => [
  {
    accessorKey: 'order_number',
    header: () => (
      <DataTableColumnHeader
        title="Order Number"
        field="order_number"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <button
        type="button"
        onClick={() => onViewDetails(row.original)}
        className="font-medium font-mono text-xs text-foreground hover:underline text-left"
      >
        {row.original.id ? row.original.order_number ?? row.original.id.substring(0, 8).toUpperCase() : '—'}
      </button>
    ),
  },
  {
    id: 'type',
    accessorFn: (row) => (row.salesman_id === null ? 'Purchase Order' : 'Salesman Order'),
    header: 'Type',
    cell: ({ row }) => {
      const isPO = row.original.salesman_id === null;
      return (
        <Badge
          variant="outline"
          className={
            isPO
              ? 'bg-purple-50 text-purple-700 border-purple-200'
              : 'bg-blue-50 text-blue-700 border-blue-200'
          }
        >
          {isPO ? 'Purchase Order' : 'Salesman Order'}
        </Badge>
      );
    },
  },
  {
    id: 'shop',
    accessorFn: (row) => row.shop?.name ?? '',
    header: 'Shop',
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.shop?.name || '—'}</div>
    ),
  },
  {
    accessorKey: 'salesman',
    header: 'Salesman',
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.salesman?.full_name || '—'}</div>
    ),
  },
  {
    accessorKey: 'distributor',
    header: 'Distributor',
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.distributor?.business_name || '—'}</div>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const statusStr = typeof row.original.status === 'object' ? (row.original.status as any)?.name : row.original.status;
      return <OrderStatusBadge status={statusStr} />;
    },
  },
  {
    accessorKey: 'gross_order_amount',
    header: ({ column }) => (
      <DataTableColumnHeader title="Gross" column={column} align="right" />
    ),
    cell: ({ row }) => (
      <div className="text-right font-mono tabular-nums text-xs text-muted-foreground">
        ₹{Number(row.original.gross_order_amount || 0).toFixed(2)}
      </div>
    ),
  },
  {
    accessorKey: 'total_gst_amount',
    header: ({ column }) => (
      <DataTableColumnHeader title="GST" column={column} align="right" />
    ),
    cell: ({ row }) => (
      <div className="text-right font-mono tabular-nums text-xs text-muted-foreground">
        ₹{Number(row.original.total_gst_amount || 0).toFixed(2)}
      </div>
    ),
  },
  {
    accessorKey: 'final_order_amount',
    header: () => (
      <DataTableColumnHeader
        title="Final Amount"
        field="final_order_amount"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
        align="right"
      />
    ),
    cell: ({ row }) => {
      const amount = Number(row.original.final_order_amount) || 0;
      return <div className="text-right font-mono tabular-nums text-sm font-medium">₹{amount.toFixed(2)}</div>;
    },
  },
  {
    accessorKey: 'total_quantity',
    header: ({ column }) => (
      <DataTableColumnHeader title="Qty" column={column} align="right" />
    ),
    cell: ({ row }) => (
      <div className="text-right tabular-nums text-muted-foreground">{row.original.total_quantity || 0}</div>
    ),
  },
  {
    accessorKey: 'created_at',
    header: () => (
      <DataTableColumnHeader
        title="Created Date"
        field="created_at"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="text-muted-foreground whitespace-nowrap text-sm">
        {formatDate(row.original.created_at)}
      </div>
    ),
  },
  {
    id: 'actions',
    enableHiding: false,
    header: () => <div className="text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">Actions</div>,
    cell: ({ row }) => {
      const statusStr = typeof row.original.status === 'object' ? (row.original.status as any)?.name : row.original.status;
      const showEdit = canUpdate && (() => {
        if (userRole === 'SALESMAN') {
          return !['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(statusStr);
        }
        if (userRole === 'DISTRIBUTOR_ADMIN' || userRole === 'MANUFACTURER_ADMIN') {
          return statusStr === 'DRAFT';
        }
        return false;
      })();
      const showCancel = canUpdate && (() => {
        if (statusStr === 'CANCELLED') return false;
        if (userRole === 'SALESMAN') {
          return !['SHIPPED', 'DELIVERED'].includes(statusStr);
        }
        if (userRole === 'DISTRIBUTOR_ADMIN' || userRole === 'SUPER_ADMIN' || userRole === 'MANUFACTURER_ADMIN') {
          return true;
        }
        return true;
      })();
      let showUpdateStatus =
        canUpdate &&
        !['DELIVERED', 'CANCELLED'].includes(statusStr);

      if (userRole === 'DISTRIBUTOR_ADMIN' && row.original.salesman_id === null) {
        showUpdateStatus = false;
      }

      const currentStatusObj = activeStatuses?.find((s) => s.name === statusStr);
      let nextStatusName: string | undefined;
      if (currentStatusObj) {
        const nextObj = activeStatuses?.find((s) => s.sequence > currentStatusObj.sequence);
        if (nextObj) nextStatusName = nextObj.name;
      }

      return (
        <div className="flex justify-end gap-1.5 items-center">
          {showUpdateStatus && nextStatusName && (
            <Button
              size="sm"
              variant="default"
              className="h-7 text-xs px-2.5 whitespace-nowrap"
              onClick={() => onUpdateStatus(row.original, nextStatusName)}
            >
              <ArrowRightLeft className="h-3 w-3 mr-1" />
              {nextStatusName}
            </Button>
          )}
          {showCancel && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => onCancel(row.original)}
                    aria-label="Cancel order"
                  />
                }
              >
                <XCircle className="h-4 w-4" />
              </TooltipTrigger>
              <TooltipContent>Cancel order</TooltipContent>
            </Tooltip>
          )}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => onViewDetails(row.original)}
                  aria-label="View order details"
                />
              }
            >
              <Eye className="h-4 w-4 text-muted-foreground" />
            </TooltipTrigger>
            <TooltipContent>View details</TooltipContent>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="More order actions"
                />
              }
            >
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onViewDetails(row.original)} className="cursor-pointer">
                  <Eye className="mr-2 h-4 w-4" />
                  View Details
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onViewHistory(row.original)} className="cursor-pointer">
                  <History className="mr-2 h-4 w-4" />
                  View History
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onViewFulfillmentLogs(row.original)} className="cursor-pointer">
                  <ClipboardList className="mr-2 h-4 w-4" />
                  Fulfillment Logs
                </DropdownMenuItem>
                {showEdit && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => onEdit(row.original)} className="cursor-pointer">
                      <Edit className="mr-2 h-4 w-4" />
                      Edit Order
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    },
  },
];
