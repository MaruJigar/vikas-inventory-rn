'use client';

import { ColumnDef } from '@tanstack/react-table';
import { ProductDto } from '@/types/api/product.types';
import Image from 'next/image';
import Link from 'next/link';
import { getImageUrl } from '@/lib/utils/image';
import { formatDate } from '@/lib/utils';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { DataTableRowActions } from '@/components/data-table/DataTableRowActions';
import { ActiveBadge } from '@/components/shared/StatusBadge';
import { Eye } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type ProductRowData = ProductDto & {
  created_at?: string;
  updated_at?: string;
  category?: { name: string };
  manufacturer?: { company_name: string };
};

interface ProductsColumnsProps {
  onEdit: (product: ProductDto) => void;
  onDelete: (product: ProductDto) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export function getProductColumns({
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
  sortBy,
  sortOrder,
  onSort,
}: ProductsColumnsProps): ColumnDef<ProductDto>[] {
  return [
    {
      id: 'thumbnail',
      header: 'Image',
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original as ProductRowData;
        const url = data.product_image_url;
        if (!url) {
          return (
            <div className="h-7 w-7 bg-muted rounded-[6px] flex items-center justify-center text-[11px] text-muted-foreground">
              —
            </div>
          );
        }
        const imageSrc = getImageUrl(url, data.updated_at);
        return (
          <div className="relative h-7 w-7 overflow-hidden rounded-[6px] border bg-muted">
            <Image
              key={imageSrc}
              src={imageSrc}
              alt={data.name}
              fill
              sizes="28px"
              className="object-cover"
            />
          </div>
        );
      },
    },
    {
      accessorKey: 'name',
      header: () => (
        <DataTableColumnHeader
          title="Name"
          field="name"
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={onSort}
        />
      ),
      cell: ({ row }) => (
        <Link
          href={`/products/${row.original.id}`}
          className="font-medium text-sm hover:underline text-foreground"
        >
          {row.original.name}
        </Link>
      ),
    },
    {
      accessorKey: 'sku',
      header: 'SKU',
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">{row.original.sku || '—'}</span>
      ),
    },
    {
      accessorKey: 'hsn_code',
      header: () => (
        <DataTableColumnHeader
          title="HSN Code"
          field="hsn_code"
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={onSort}
        />
      ),
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">{row.original.hsn_code || '—'}</span>
      ),
    },
    {
      id: 'category',
      header: () => (
        <DataTableColumnHeader
          title="Category"
          field="category"
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={onSort}
        />
      ),
      cell: ({ row }) => {
        const data = row.original as ProductRowData;
        return <span className="text-sm">{data.category?.name || 'Uncategorized'}</span>;
      },
    },
    {
      id: 'manufacturer',
      accessorFn: (row) =>
        (row as ProductRowData).manufacturer?.company_name ||
        row.external_manufacturer_name ||
        '',
      header: 'Manufacturer',
      cell: ({ row }) => {
        const data = row.original as ProductRowData;
        return (
          <span className="text-sm">
            {data.manufacturer?.company_name || data.external_manufacturer_name || '—'}
          </span>
        );
      },
    },
    {
      accessorKey: 'mrp',
      header: () => (
        <DataTableColumnHeader
          title="MRP"
          field="mrp"
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={onSort}
          align="right"
        />
      ),
      cell: ({ row }) => (
        <div className="text-right font-mono tabular-nums text-sm font-medium">
          ₹{Number(row.original.mrp || 0).toFixed(2)}
        </div>
      ),
    },
    {
      accessorKey: 'gst_percent',
      header: ({ column }) => (
        <DataTableColumnHeader title="GST %" column={column} align="right" />
      ),
      cell: ({ row }) => (
        <div className="text-right tabular-nums text-sm text-muted-foreground">{row.original.gst_percent ?? 0}%</div>
      ),
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }) => <ActiveBadge isActive={row.original.is_active ?? true} />,
    },
    {
      id: 'created_at',
      header: () => (
        <DataTableColumnHeader
          title="Created At"
          field="created_at"
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={onSort}
        />
      ),
      cell: ({ row }) => {
        const data = row.original as ProductRowData;
        return (
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {formatDate(data.created_at)}
          </span>
        );
      },
    },
    {
      id: 'actions',
      enableHiding: false,
      header: () => <div className="text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">Actions</div>,
      cell: ({ row }) => {
        const product = row.original;
        return (
          <DataTableRowActions
            inlineActions={
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Link
                      href={`/products/${product.id}`}
                      aria-label="View product details"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    />
                  }
                >
                  <Eye className="h-4 w-4" />
                </TooltipTrigger>
                <TooltipContent>View product details</TooltipContent>
              </Tooltip>
            }
            onEdit={canEdit ? () => onEdit(product) : undefined}
            editLabel="Edit product"
            onDelete={canDelete ? () => onDelete(product) : undefined}
            deleteLabel="Delete product"
          />
        );
      },
    },
  ];
}
