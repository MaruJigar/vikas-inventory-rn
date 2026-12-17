import { ColumnDef } from '@tanstack/react-table';
import { ManufacturerDto } from '@/types/api/manufacturer.types';
import { formatDate } from '@/lib/utils';
import { ManufacturerStatusBadge } from './components/ManufacturerStatusBadge';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { DataTableRowActions } from '@/components/data-table/DataTableRowActions';

interface ManufacturersColumnsProps {
  onViewDetails: (manufacturer: ManufacturerDto) => void;
  onEdit: (manufacturer: ManufacturerDto) => void;
  onDelete: (manufacturer: ManufacturerDto) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getManufacturersColumns = ({
  onViewDetails,
  onEdit,
  onDelete,
  canEdit = true,
  canDelete = true,
  sortBy,
  sortOrder,
  onSort,
}: ManufacturersColumnsProps): ColumnDef<ManufacturerDto>[] => [
  {
    accessorKey: 'company_name',
    header: () => (
      <DataTableColumnHeader
        title="Company Name"
        field="company_name"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="font-medium text-foreground">{row.original.company_name}</div>
    ),
  },
  {
    accessorKey: 'contact_person',
    header: 'Contact Person',
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.contact_person || '—'}</div>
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
    accessorKey: 'gst_number',
    header: 'GST Number',
    cell: ({ row }) => (
      <div className="text-muted-foreground font-mono text-xs">{row.original.gst_number || '—'}</div>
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
    id: 'status',
    header: 'Status',
    cell: ({ row }) => <ManufacturerStatusBadge isActive={row.original.is_active} />,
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
        viewLabel="View manufacturer details"
        onEdit={canEdit ? () => onEdit(row.original) : undefined}
        editLabel="Edit manufacturer"
        onDelete={canDelete ? () => onDelete(row.original) : undefined}
        deleteLabel="Delete manufacturer"
      />
    ),
  },
];
