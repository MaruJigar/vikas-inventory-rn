import { ColumnDef } from '@tanstack/react-table';
import { AuditLogDto } from './types';
import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { DataTableRowActions } from '@/components/data-table/DataTableRowActions';

interface AuditLogsColumnsProps {
  onViewDetails: (log: AuditLogDto) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getAuditLogsColumns = ({
  onViewDetails,
  sortBy,
  sortOrder,
  onSort,
}: AuditLogsColumnsProps): ColumnDef<AuditLogDto>[] => [
  {
    accessorKey: 'created_at',
    header: () => (
      <DataTableColumnHeader
        title="Timestamp (IST)"
        field="created_at"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <span className="text-xs font-mono text-muted-foreground whitespace-nowrap">
        {formatDate(row.original.created_at)}
      </span>
    ),
  },
  {
    accessorKey: 'action',
    header: () => (
      <DataTableColumnHeader
        title="Action"
        field="action"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 font-semibold text-xs">
        {row.original.action}
      </Badge>
    ),
  },
  {
    accessorKey: 'entity_type',
    header: () => (
      <DataTableColumnHeader
        title="Entity Type"
        field="entity_type"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <span className="text-sm font-medium text-foreground">{row.original.entity_type || '—'}</span>
    ),
  },
  {
    accessorKey: 'entity_id',
    header: 'Entity ID',
    cell: ({ row }) => (
      <span
        className="text-xs font-mono text-muted-foreground truncate block max-w-[140px]"
        title={row.original.entity_id || undefined}
      >
        {row.original.entity_id || '—'}
      </span>
    ),
  },
  {
    accessorKey: 'actor_user_id',
    header: 'Actor User ID',
    cell: ({ row }) => (
      <span
        className="text-xs font-mono text-muted-foreground truncate block max-w-[140px]"
        title={row.original.actor_user_id || undefined}
      >
        {row.original.actor_user_id || 'SYSTEM'}
      </span>
    ),
  },
  {
    accessorKey: 'actor_role',
    header: () => (
      <DataTableColumnHeader
        title="Actor Role"
        field="actor_role"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground">{row.original.actor_role || '—'}</span>
    ),
  },
  {
    accessorKey: 'ip_address',
    header: 'IP Address',
    cell: ({ row }) => (
      <span className="text-xs font-mono text-muted-foreground">
        {row.original.ip_address || '—'}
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
        viewLabel="Inspect audit event"
      />
    ),
  },
];
