import { ColumnDef } from '@tanstack/react-table';
import { CategoryDto } from '@/types/api/product.types';
import { formatDate } from '@/lib/utils';
import { Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { DataTableRowActions } from '@/components/data-table/DataTableRowActions';

type CategoryRowData = CategoryDto & {
  parent?: { name: string };
};

interface CategoryColumnsProps {
  onViewDetails: (category: CategoryDto) => void;
  onEdit: (category: CategoryDto) => void;
  onDelete: (category: CategoryDto) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getCategoryColumns = ({
  onViewDetails,
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
  sortBy,
  sortOrder,
  onSort,
}: CategoryColumnsProps): ColumnDef<CategoryDto>[] => [
  {
    accessorKey: 'name',
    header: () => (
      <DataTableColumnHeader
        title="Category Name"
        field="name"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <div className="p-1.5 bg-muted rounded-md text-muted-foreground">
          <Layers className="h-4 w-4" />
        </div>
        <span className="font-medium text-foreground">{row.original.name}</span>
      </div>
    ),
  },
  {
    id: 'parent',
    header: 'Parent Category',
    cell: ({ row }) => {
      const data = row.original as CategoryRowData;
      return data.parent?.name ? (
        <Badge variant="secondary" className="font-normal">
          {data.parent.name}
        </Badge>
      ) : (
        <span className="text-muted-foreground text-sm">—</span>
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
      <span className="text-sm text-muted-foreground whitespace-nowrap">
        {formatDate(row.getValue('created_at'))}
      </span>
    ),
  },
  {
    accessorKey: 'updated_at',
    header: () => (
      <DataTableColumnHeader
        title="Updated Date"
        field="updated_at"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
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
        viewLabel="View category details"
        onEdit={canEdit ? () => onEdit(row.original) : undefined}
        editLabel="Edit category"
        onDelete={canDelete ? () => onDelete(row.original) : undefined}
        deleteLabel="Delete category"
      />
    ),
  },
];
