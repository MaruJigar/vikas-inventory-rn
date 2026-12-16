import { ColumnDef } from '@tanstack/react-table';
import { formatDate } from '@/lib/utils';
import { ApprovalRequestDto } from '@/types/approval.types';
import { ApprovalStatusBadge } from './ApprovalStatusBadge';
import { CheckCircle, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface GetColumnsProps {
  onReview: (id: string) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getApprovalColumns = ({
  onReview,
  sortBy,
  sortOrder,
  onSort,
}: GetColumnsProps): ColumnDef<ApprovalRequestDto>[] => [
  {
    accessorKey: 'request_type',
    header: () => (
      <DataTableColumnHeader
        title="Type"
        field="request_type"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <span className="font-medium text-foreground">
        {row.getValue<string>('request_type').replace(/_/g, ' ')}
      </span>
    ),
  },
  {
    accessorKey: 'requester_name',
    header: 'Requester',
    cell: ({ row }) => row.original.requester_name || '—',
  },
  {
    accessorKey: 'salesman_name',
    header: 'Salesman',
    cell: ({ row }) => row.original.salesman_name || '—',
  },
  {
    accessorKey: 'distributor_name',
    header: 'Distributor',
    cell: ({ row }) => row.original.distributor_name || '—',
  },
  {
    accessorKey: 'manufacturer_name',
    header: 'Manufacturer',
    cell: ({ row }) => row.original.manufacturer_name || '—',
  },
  {
    accessorKey: 'shop_name',
    header: 'Shop',
    cell: ({ row }) => row.original.shop_name || '—',
  },
  {
    accessorKey: 'status',
    header: () => (
      <DataTableColumnHeader
        title="Status"
        field="status"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => <ApprovalStatusBadge status={row.original.status} />,
  },
  {
    id: 'created_at',
    accessorKey: 'submitted_at',
    header: () => (
      <DataTableColumnHeader
        title="Submitted"
        field="created_at"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => {
      const dateStr = row.original.submitted_at || (row.original as any).created_at;
      return <span className="text-muted-foreground whitespace-nowrap text-sm">{formatDate(dateStr)}</span>;
    },
  },
  {
    id: 'actions',
    enableHiding: false,
    header: () => <div className="text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">Actions</div>,
    cell: ({ row }) => {
      const approval = row.original;
      const isPending = approval.status === 'PENDING_APPROVAL';

      return (
        <div className="flex justify-end">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant={isPending ? 'outline' : 'ghost'}
                  size="sm"
                  onClick={() => onReview(approval.id)}
                  className="h-8 gap-1.5"
                />
              }
            >
              {isPending ? (
                <>
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Review</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>View</span>
                </>
              )}
            </TooltipTrigger>
            <TooltipContent>{isPending ? 'Review approval request' : 'View request details'}</TooltipContent>
          </Tooltip>
        </div>
      );
    },
  },
];
