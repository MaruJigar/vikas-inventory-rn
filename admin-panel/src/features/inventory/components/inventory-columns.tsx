import { ColumnDef } from '@tanstack/react-table';
import { InventoryDto } from '@/types/api/inventory.types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/utils';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { SlidersHorizontal } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface InventoryColumnsProps {
  onAdjustStock?: (inventory: InventoryDto) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getInventoryColumns = ({
  onAdjustStock,
  sortBy,
  sortOrder,
  onSort,
}: InventoryColumnsProps = {}): ColumnDef<InventoryDto>[] => [
  {
    accessorKey: 'product.name',
    header: 'Product Name',
    cell: ({ row }) => {
      const name = row.original.product?.name || 'Unknown Product';
      return <div className="font-medium text-foreground">{name}</div>;
    },
  },
  {
    accessorKey: 'product.sku',
    header: 'SKU',
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">
        {row.original.product?.sku || '—'}
      </span>
    ),
  },
  {
    accessorKey: 'available_quantity',
    header: () => (
      <DataTableColumnHeader
        title="Available"
        field="available_quantity"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => {
      const qty = row.original.available_quantity;
      return (
        <Badge variant={qty > 0 ? 'default' : 'destructive'} className="font-semibold">
          {qty} {row.original.product?.unit || ''}
        </Badge>
      );
    },
  },
  {
    id: 'status',
    header: 'Stock Status',
    cell: ({ row }) => {
      const status = row.original.stock_status || 'NORMAL';
      const threshold = row.original.low_stock_threshold;

      let variant: 'default' | 'destructive' | 'secondary' | 'outline' = 'outline';
      let className = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      let label = 'Normal';

      if (status === 'OUT_OF_STOCK') {
        variant = 'destructive';
        className = '';
        label = 'Out of Stock';
      } else if (status === 'LOW_STOCK') {
        variant = 'outline';
        className = 'bg-amber-50 text-amber-700 border-amber-200';
        label = 'Low Stock';
      }

      return (
        <div className="flex flex-col gap-1 items-start">
          <Badge variant={variant} className={className}>
            {label}
          </Badge>
          {threshold !== null && threshold !== undefined && (
            <span className="text-xs text-muted-foreground">Threshold: {threshold}</span>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: 'reserved_quantity',
    header: () => (
      <DataTableColumnHeader
        title="Reserved"
        field="reserved_quantity"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
        align="right"
      />
    ),
    cell: ({ row }) => (
      <div className="text-right font-mono tabular-nums text-sm">{row.original.reserved_quantity || 0}</div>
    ),
  },
  {
    accessorKey: 'backordered_quantity',
    header: () => (
      <DataTableColumnHeader
        title="Backordered"
        field="backordered_quantity"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
        align="right"
      />
    ),
    cell: ({ row }) => (
      <div className="text-right font-mono tabular-nums text-sm">{row.original.backordered_quantity || 0}</div>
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
        {formatDate((row.original as any).updated_at)}
      </span>
    ),
  },
  ...(onAdjustStock
    ? [
        {
          id: 'actions',
          enableHiding: false,
          header: () => (
            <div className="text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Actions
            </div>
          ),
          cell: ({ row }: { row: { original: InventoryDto } }) => (
            <div className="flex justify-end">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onAdjustStock(row.original)}
                      aria-label="Adjust stock"
                    />
                  }
                >
                  <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>Adjust stock</TooltipContent>
              </Tooltip>
            </div>
          ),
        } satisfies ColumnDef<InventoryDto>,
      ]
    : []),
];
