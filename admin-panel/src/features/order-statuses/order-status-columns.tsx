import { ColumnDef } from '@tanstack/react-table';
import { OrderStatusDto } from '@/types/api/order-status.types';
import { formatDate } from '@/lib/utils';
import { ListOrdered, Power } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { DataTableRowActions } from '@/components/data-table/DataTableRowActions';

interface OrderStatusColumnsProps {
  onViewDetails: (status: OrderStatusDto) => void;
  onEdit: (status: OrderStatusDto) => void;
  onToggleActive: (status: OrderStatusDto) => void;
  canManage?: boolean;
}

export const getOrderStatusColumns = ({
  onViewDetails,
  onEdit,
  onToggleActive,
  canManage = true,
}: OrderStatusColumnsProps): ColumnDef<OrderStatusDto>[] => [
  {
    accessorKey: 'sequence',
    header: ({ column }) => <DataTableColumnHeader title="Sequence" column={column} />,
    cell: ({ row }) => (
      <Badge variant="outline" className="font-mono font-medium">
        #{row.original.sequence}
      </Badge>
    ),
  },
  {
    accessorKey: 'name',
    header: ({ column }) => <DataTableColumnHeader title="Status Name" column={column} />,
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <div className="p-1.5 bg-muted rounded-md text-muted-foreground">
          <ListOrdered className="h-4 w-4" />
        </div>
        <span className="font-semibold text-foreground">{row.original.name}</span>
      </div>
    ),
  },
  {
    accessorKey: 'isactive',
    header: ({ column }) => <DataTableColumnHeader title="Status" column={column} />,
    cell: ({ row }) => {
      const isActive = row.original.isactive;
      return isActive ? (
        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
          Active
        </Badge>
      ) : (
        <Badge variant="secondary" className="text-muted-foreground font-medium">
          Inactive
        </Badge>
      );
    },
  },
  {
    accessorKey: 'can_cancel_order',
    header: ({ column }) => <DataTableColumnHeader title="Can Cancel" column={column} />,
    cell: ({ row }) => {
      return row.original.can_cancel_order ? (
        <Badge variant="outline" className="text-sky-700 border-sky-300 bg-sky-50 font-normal">
          Yes
        </Badge>
      ) : (
        <span className="text-muted-foreground text-sm">No</span>
      );
    },
  },
  {
    id: 'special_type',
    accessorFn: (row) => (row.is_cancel_status ? 'Cancellation' : row.is_dispatch_status ? 'Dispatch' : ''),
    header: ({ column }) => <DataTableColumnHeader title="Special Type" column={column} />,
    cell: ({ row }) => {
      if (row.original.is_cancel_status) {
        return (
          <Badge variant="destructive" className="font-normal">
            Cancellation
          </Badge>
        );
      }
      if (row.original.is_dispatch_status) {
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 font-normal">
            Dispatch
          </Badge>
        );
      }
      return <span className="text-muted-foreground text-sm">—</span>;
    },
  },
  {
    accessorKey: 'created_at',
    header: ({ column }) => <DataTableColumnHeader title="Created Date" column={column} />,
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground whitespace-nowrap">
        {formatDate(row.getValue('created_at'))}
      </span>
    ),
  },
  {
    accessorKey: 'updated_at',
    header: ({ column }) => <DataTableColumnHeader title="Updated Date" column={column} />,
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground whitespace-nowrap">
        {formatDate(row.getValue('updated_at'))}
      </span>
    ),
  },
  {
    id: 'actions',
    enableHiding: false,
    header: () => <div className="text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">Actions</div>,
    cell: ({ row }) => (
      <DataTableRowActions
        onView={() => onViewDetails(row.original)}
        viewLabel="View status details"
        onEdit={canManage ? () => onEdit(row.original) : undefined}
        editLabel="Edit status"
        extraActions={
          canManage
            ? [
                {
                  label: row.original.isactive ? 'Mark as Inactive' : 'Mark as Active',
                  icon: <Power className="h-4 w-4 text-muted-foreground" />,
                  onClick: () => onToggleActive(row.original),
                },
              ]
            : []
        }
      />
    ),
  },
];
