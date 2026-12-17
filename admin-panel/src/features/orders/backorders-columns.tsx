import { ColumnDef } from '@tanstack/react-table';
import { BackorderDto } from '@/types/api/order.types';
import { formatDate } from '@/lib/utils';
import { ArrowRightLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UserRole } from '@/store/useAuthStore';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { DataTableRowActions } from '@/components/data-table/DataTableRowActions';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface BackordersColumnsProps {
  userRole: UserRole | undefined;
  canResolve?: boolean;
  onViewDetails: (backorder: BackorderDto) => void;
  onResolve: (backorder: BackorderDto) => void;
}

export const getBackordersColumns = ({
  userRole,
  canResolve = true,
  onViewDetails,
  onResolve,
}: BackordersColumnsProps): ColumnDef<BackorderDto>[] => [
  {
    id: 'product',
    accessorFn: (row) => row.product?.name ?? '',
    header: ({ column }) => <DataTableColumnHeader title="Product" column={column} />,
    cell: ({ row }) => (
      <div>
        <div className="font-medium text-foreground">{row.original.product?.name || '—'}</div>
        <div className="text-xs font-mono text-muted-foreground">
          SKU: {row.original.product?.sku || '—'}
        </div>
      </div>
    ),
  },
  {
    id: 'remaining',
    accessorFn: (row) => Number(row.quantity) - Number(row.resolved_quantity),
    header: ({ column }) => <DataTableColumnHeader title="Allocation" column={column} />,
    cell: ({ row }) => {
      const remaining = Number(row.original.quantity) - Number(row.original.resolved_quantity);
      return (
        <div className="space-y-0.5 text-xs">
          <div className="flex justify-between w-24">
            <span className="text-muted-foreground">Req:</span>
            <span className="font-medium">{row.original.quantity}</span>
          </div>
          <div className="flex justify-between w-24">
            <span className="text-muted-foreground">Alloc:</span>
            <span className="font-medium text-blue-600">{row.original.resolved_quantity}</span>
          </div>
          <div className="flex justify-between w-24 border-t pt-0.5">
            <span className="text-muted-foreground">Rem:</span>
            <span className="font-semibold text-foreground">{remaining}</span>
          </div>
        </div>
      );
    },
  },
  {
    id: 'distributor',
    accessorFn: (row) => row.distributor?.business_name ?? '',
    header: ({ column }) => <DataTableColumnHeader title="Context" column={column} />,
    cell: ({ row }) => (
      <div className="text-sm">
        <div className="font-medium text-foreground">{row.original.distributor?.business_name || '—'}</div>
        <div className="text-muted-foreground text-xs mt-0.5">
          SM: {row.original.order?.salesman?.full_name || '—'}
        </div>
        <div className="text-muted-foreground text-xs font-mono mt-0.5">
          Ord: {row.original.order?.order_number || '—'}
        </div>
      </div>
    ),
  },
  {
    accessorKey: 'status',
    header: ({ column }) => <DataTableColumnHeader title="Status" column={column} />,
    cell: ({ row }) => {
      const status = row.original.status;
      let colorClass = 'bg-muted text-muted-foreground';

      if (status === 'RESOLVED') colorClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      if (status === 'PARTIALLY_ALLOCATED') colorClass = 'bg-blue-50 text-blue-700 border-blue-200';
      if (status === 'OPEN') colorClass = 'bg-amber-50 text-amber-700 border-amber-200';
      if (status === 'CANCELLED') colorClass = 'bg-red-50 text-red-700 border-red-200';

      return (
        <Badge variant="outline" className={colorClass}>
          {status.replace(/_/g, ' ')}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'created_at',
    header: ({ column }) => <DataTableColumnHeader title="Created Date" column={column} />,
    cell: ({ row }) => (
      <div className="text-sm text-muted-foreground whitespace-nowrap">
        {formatDate(row.original.created_at)}
      </div>
    ),
  },
  {
    id: 'actions',
    enableHiding: false,
    header: () => <div className="text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">Actions</div>,
    cell: ({ row }) => {
      const showResolve =
        canResolve &&
        ['SUPER_ADMIN', 'DISTRIBUTOR_ADMIN'].includes(userRole || '') &&
        !['RESOLVED', 'CANCELLED'].includes(row.original.status);

      return (
        <DataTableRowActions
          inlineActions={
            showResolve ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={() => onResolve(row.original)}
                      aria-label="Resolve allocation"
                    />
                  }
                >
                  <ArrowRightLeft className="h-4 w-4" />
                </TooltipTrigger>
                <TooltipContent>Resolve allocation</TooltipContent>
              </Tooltip>
            ) : undefined
          }
          onView={() => onViewDetails(row.original)}
          viewLabel="View backorder details"
        />
      );
    },
  },
];
