import { ColumnDef } from '@tanstack/react-table';
import { ShopDto, ManufacturerShopDto } from '@/types/api/shop.types';
import { formatDate } from '@/lib/utils';
import { Image as ImageIcon, MapPin } from 'lucide-react';
import { ShopStatusBadge } from './components/shop-status-badge';
import { ActiveBadge } from '@/components/shared/StatusBadge';
import Image from 'next/image';
import { getImageUrl } from '@/lib/utils/image';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { DataTableRowActions } from '@/components/data-table/DataTableRowActions';

interface ShopsColumnsProps {
  onViewDetails: (shop: ShopDto) => void;
  onEdit: (shop: ShopDto) => void;
  onUploadImage: (shop: ShopDto) => void;
  onDelete: (shop: ShopDto) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getShopsColumns = ({
  onViewDetails,
  onEdit,
  onUploadImage,
  onDelete,
  canEdit = true,
  canDelete = true,
  sortBy,
  sortOrder,
  onSort,
}: ShopsColumnsProps): ColumnDef<ShopDto>[] => [
  {
    accessorKey: 'verification_photo_url',
    header: 'Image',
    enableSorting: false,
    cell: ({ row }) => {
      const url = row.original.verification_photo_url;
      if (!url) {
        return (
          <div className="h-7 w-7 bg-muted rounded-[6px] flex items-center justify-center text-[11px] text-muted-foreground">
            —
          </div>
        );
      }
      return (
        <div className="relative h-7 w-7 overflow-hidden rounded-[6px] border bg-muted">
          <Image
            src={getImageUrl(url, row.original.updated_at)}
            alt={row.original.name}
            fill
            sizes="40px"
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
        title="Shop Name"
        field="name"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="font-medium text-foreground">{row.original.name}</div>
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
    accessorKey: 'phone',
    header: 'Mobile',
    cell: ({ row }) => (
      <div className="text-muted-foreground font-mono text-xs">{row.original.phone || '—'}</div>
    ),
  },
  {
    accessorKey: 'city',
    header: 'City',
    cell: ({ row }) => {
      const shop = row.original as ShopDto & { city_name?: string };
      const city = shop.city;
      const cityName = city && typeof city === 'object' ? (city as Record<string, string>).name : city;
      return <div className="text-muted-foreground">{cityName || shop.city_name || '—'}</div>;
    },
  },
  {
    accessorKey: 'state',
    header: 'State',
    cell: ({ row }) => {
      const shop = row.original as ShopDto & { state_name?: string };
      const state = shop.state;
      const stateName = state && typeof state === 'object' ? (state as Record<string, string>).name : state;
      return <div className="text-muted-foreground">{stateName || shop.state_name || '—'}</div>;
    },
  },
  {
    accessorKey: 'gst_number',
    header: 'GST Number',
    cell: ({ row }) => (
      <div className="text-muted-foreground font-mono text-xs">{row.original.gst_number || '—'}</div>
    ),
  },
  {
    accessorKey: 'maps_link',
    header: 'Location',
    cell: ({ row }) => {
      const mapsLink = row.original.maps_link;
      return mapsLink ? (
        <a
          href={mapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center text-xs font-medium text-blue-600 hover:underline"
        >
          <MapPin className="h-3.5 w-3.5 mr-1" />
          View Map
        </a>
      ) : (
        <span className="text-muted-foreground">—</span>
      );
    },
  },
  {
    accessorKey: 'verification_status',
    header: 'Status',
    cell: ({ row }) => <ShopStatusBadge status={row.original.verification_status} />,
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
    cell: ({ row }) => (
      <DataTableRowActions
        onView={() => onViewDetails(row.original)}
        viewLabel="View shop details"
        onEdit={canEdit ? () => onEdit(row.original) : undefined}
        editLabel="Edit shop"
        onDelete={canDelete ? () => onDelete(row.original) : undefined}
        deleteLabel="Delete shop"
        extraActions={
          canEdit
            ? [
                {
                  label: 'Upload Image',
                  icon: <ImageIcon className="h-4 w-4" />,
                  onClick: () => onUploadImage(row.original),
                },
              ]
            : undefined
        }
      />
    ),
  },
];

interface ManufacturerShopsColumnsProps {
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getManufacturerShopsColumns = ({
  sortBy,
  sortOrder,
  onSort,
}: ManufacturerShopsColumnsProps = {}): ColumnDef<ManufacturerShopDto>[] => [
  {
    accessorKey: 'name',
    header: () => (
      <DataTableColumnHeader
        title="Shop Name"
        field="name"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="font-medium text-foreground">{row.original.name}</div>
    ),
  },
  {
    accessorKey: 'owner_name',
    header: () => (
      <DataTableColumnHeader
        title="Owner Name"
        field="owner_name"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.owner_name || '—'}</div>
    ),
  },
  {
    accessorKey: 'phone',
    header: () => (
      <DataTableColumnHeader
        title="Mobile"
        field="phone"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="text-muted-foreground font-mono text-xs">{row.original.phone || '—'}</div>
    ),
  },
  {
    accessorKey: 'city',
    header: () => (
      <DataTableColumnHeader
        title="City"
        field="city"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.city || '—'}</div>
    ),
  },
  {
    accessorKey: 'state',
    header: () => (
      <DataTableColumnHeader
        title="State"
        field="state"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.original.state || '—'}</div>
    ),
  },
];
