import { ColumnDef } from '@tanstack/react-table';
import { SalesmanDto } from '@/types/api/salesman.types';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle } from 'lucide-react';
import { SalesmanStatusBadge } from './components/SalesmanStatusBadge';
import { ActiveBadge } from '@/components/shared/StatusBadge';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { DataTableRowActions } from '@/components/data-table/DataTableRowActions';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type SalesmanRowData = SalesmanDto & {
  distributor?: { business_name: string };
};

interface SalesmenColumnsProps {
  onViewDetails: (salesman: SalesmanDto) => void;
  onEdit: (salesman: SalesmanDto) => void;
  onReview: (salesman: SalesmanDto, action: 'APPROVE' | 'REJECT') => void;
  canEdit?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getSalesmenColumns = ({
  onViewDetails,
  onEdit,
  onReview,
  canEdit = true,
  sortBy,
  sortOrder,
  onSort,
}: SalesmenColumnsProps): ColumnDef<SalesmanDto>[] => [
  {
    accessorKey: 'full_name',
    header: () => (
      <DataTableColumnHeader
        title="Full Name"
        field="full_name"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="font-medium text-foreground">{row.original.full_name}</div>
    ),
  },
  {
    accessorKey: 'email',
    header: 'Email',
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.email || '—'}</div>
    ),
  },
  {
    accessorKey: 'phone',
    header: 'Phone',
    cell: ({ row }) => (
      <div className="text-muted-foreground font-mono text-xs">{row.original.phone || '—'}</div>
    ),
  },
  {
    id: 'distributor',
    header: 'Distributor',
    cell: ({ row }) => {
      const data = row.original as SalesmanRowData;
      return (
        <div className="text-muted-foreground text-sm truncate max-w-[160px]" title={data.distributor?.business_name || undefined}>
          {data.distributor?.business_name || '—'}
        </div>
      );
    },
  },
  {
    accessorKey: 'city_name',
    header: 'City',
    cell: ({ row }) => (
      <div className="text-muted-foreground text-sm">{row.original.city_name || '—'}</div>
    ),
  },
  {
    accessorKey: 'state_name',
    header: 'State',
    cell: ({ row }) => (
      <div className="text-muted-foreground text-sm">{row.original.state_name || '—'}</div>
    ),
  },
  {
    accessorKey: 'approval_status',
    header: 'Approval Status',
    cell: ({ row }) => <SalesmanStatusBadge status={row.original.approval_status} />,
  },
  {
    accessorKey: 'is_active',
    header: 'Active',
    cell: ({ row }) => <ActiveBadge isActive={Boolean(row.original.is_active)} />,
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
      const isPending = row.original.approval_status === 'PENDING_APPROVAL';

      return (
        <DataTableRowActions
          inlineActions={
            canEdit && isPending ? (
              <>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                        onClick={() => onReview(row.original, 'APPROVE')}
                        aria-label="Approve salesman"
                      />
                    }
                  >
                    <CheckCircle className="h-4 w-4" />
                  </TooltipTrigger>
                  <TooltipContent>Approve salesman</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => onReview(row.original, 'REJECT')}
                        aria-label="Reject salesman"
                      />
                    }
                  >
                    <XCircle className="h-4 w-4" />
                  </TooltipTrigger>
                  <TooltipContent>Reject salesman</TooltipContent>
                </Tooltip>
              </>
            ) : undefined
          }
          onView={() => onViewDetails(row.original)}
          viewLabel="View salesman details"
          onEdit={canEdit ? () => onEdit(row.original) : undefined}
          editLabel="Edit salesman"
        />
      );
    },
  },
];
