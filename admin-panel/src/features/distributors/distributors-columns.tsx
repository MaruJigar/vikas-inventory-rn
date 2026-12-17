import { ColumnDef } from '@tanstack/react-table';
import { DistributorDto } from '@/types/api/distributor.types';
import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { DistributorStatusBadge } from './components/DistributorStatusBadge';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { DataTableRowActions } from '@/components/data-table/DataTableRowActions';

interface DistributorsColumnsProps {
  onViewDetails: (distributor: DistributorDto) => void;
  onEdit: (distributor: DistributorDto) => void;
  onDelete: (distributor: DistributorDto) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getDistributorsColumns = ({
  onViewDetails,
  onEdit,
  onDelete,
  canEdit = true,
  canDelete = true,
  sortBy,
  sortOrder,
  onSort,
}: DistributorsColumnsProps): ColumnDef<DistributorDto>[] => [
  {
    accessorKey: 'business_name',
    header: () => (
      <DataTableColumnHeader
        title="Business Name"
        field="business_name"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="font-medium text-foreground">{row.original.business_name}</div>
    ),
  },
  {
    accessorKey: 'owner_name',
    header: 'Owner Name',
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.owner_name || '—'}</div>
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
    accessorKey: 'city',
    header: 'City',
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.city || '—'}</div>
    ),
  },
  {
    accessorKey: 'state',
    header: 'State',
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.state || '—'}</div>
    ),
  },
  {
    accessorKey: 'gst_number',
    header: 'GST Number',
    cell: ({ row }) => (
      <div className="text-muted-foreground font-mono text-xs">{row.original.gst_number || '—'}</div>
    ),
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => <DistributorStatusBadge isActive={row.original.is_active} />,
  },
  {
    accessorKey: 'is_internal_distributor',
    header: 'Internal',
    cell: ({ row }) => {
      const isInternal = Boolean(row.original.is_internal_distributor);
      return isInternal ? (
        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
          Yes
        </Badge>
      ) : (
        <Badge variant="outline" className="bg-muted text-muted-foreground">
          No
        </Badge>
      );
    },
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
    cell: ({ row }) => (
      <DataTableRowActions
        onView={() => onViewDetails(row.original)}
        viewLabel="View distributor details"
        onEdit={canEdit ? () => onEdit(row.original) : undefined}
        editLabel="Edit distributor"
        onDelete={canDelete ? () => onDelete(row.original) : undefined}
        deleteLabel="Delete distributor"
      />
    ),
  },
];
