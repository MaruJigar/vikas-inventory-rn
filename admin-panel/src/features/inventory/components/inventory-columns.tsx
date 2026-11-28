// Note: We'll use our own ColumnDef from tanstack table
import { ColumnDef as TableColumnDef } from '@tanstack/react-table';
import { InventoryDto } from '@/types/api/inventory.types';
import { Badge } from '@/components/ui/badge';

export const getInventoryColumns = (): TableColumnDef<InventoryDto>[] => [
  {
    accessorKey: 'product.name',
    header: 'Product Name',
    cell: ({ row }) => {
      const name = row.original.product?.name || 'Unknown Product';
      return <div className="font-medium text-slate-900">{name}</div>;
    },
  },
  {
    accessorKey: 'product.sku',
    header: 'SKU',
    cell: ({ row }) => row.original.product?.sku || '-',
  },
  {
    accessorKey: 'available_quantity',
    header: 'Available',
    cell: ({ row }) => {
      const qty = row.original.available_quantity;
      return (
        <Badge variant={qty > 0 ? 'default' : 'destructive'} className="font-semibold">
          {qty} {row.original.product?.unit}
        </Badge>
      );
    },
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.original.stock_status || 'NORMAL';
      const threshold = row.original.low_stock_threshold;
      
      let variant: "default" | "destructive" | "secondary" | "outline" = "default";
      let label = 'Normal';
      
      if (status === 'OUT_OF_STOCK') {
        variant = 'destructive';
        label = 'Out of Stock';
      } else if (status === 'LOW_STOCK') {
        variant = 'secondary';
        label = 'Low Stock';
      }
      
      return (
        <div className="flex flex-col gap-1 items-start">
          <Badge variant={variant}>{label}</Badge>
          {threshold !== null && threshold !== undefined && (
            <span className="text-xs text-slate-500">Threshold: {threshold}</span>
          )}
        </div>
      );
    }
  },
  {
    accessorKey: 'reserved_quantity',
    header: 'Reserved',
    cell: ({ row }) => row.original.reserved_quantity || 0,
  },
  {
    accessorKey: 'backordered_quantity',
    header: 'Backordered',
    cell: ({ row }) => row.original.backordered_quantity || 0,
  },
];
