import { ColumnDef } from '@tanstack/react-table';
import { VisitDto } from '@/types/api/visit.types';
import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { MapPin, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';

interface VisitsColumnsProps {
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

export const getVisitsColumns = ({
  sortBy,
  sortOrder,
  onSort,
}: VisitsColumnsProps = {}): ColumnDef<VisitDto>[] => [
  {
    accessorKey: 'shop.name',
    header: 'Shop Name',
    cell: ({ row }) => {
      const shop = row.original.shop;
      return <div className="font-medium text-foreground">{shop?.name || '—'}</div>;
    },
  },
  {
    accessorKey: 'salesman.full_name',
    header: 'Salesman',
    cell: ({ row }) => {
      const salesman = row.original.salesman;
      return <div className="text-muted-foreground">{salesman?.full_name || '—'}</div>;
    },
  },
  {
    accessorKey: 'started_at',
    header: () => (
      <DataTableColumnHeader
        title="Started At"
        field="started_at"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="text-sm text-muted-foreground whitespace-nowrap">
        {formatDate(row.original.started_at)}
      </div>
    ),
  },
  {
    accessorKey: 'ended_at',
    header: () => (
      <DataTableColumnHeader
        title="Ended At"
        field="ended_at"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={onSort}
      />
    ),
    cell: ({ row }) => (
      <div className="text-sm text-muted-foreground whitespace-nowrap">
        {formatDate(row.original.ended_at)}
      </div>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.original.status;
      let className = 'bg-muted text-muted-foreground';
      if (status === 'ACTIVE' || status === 'ONGOING') {
        className = 'bg-blue-50 text-blue-700 border-blue-200';
      } else if (status === 'CLOSED') {
        className = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      }

      return (
        <Badge variant="outline" className={className}>
          {status}
        </Badge>
      );
    },
  },
  {
    id: 'location',
    header: 'Start Location',
    cell: ({ row }) => {
      const coords = row.original.start_location?.coordinates;
      if (!coords || coords.length !== 2) return <span className="text-muted-foreground">—</span>;

      const [lng, lat] = coords;
      const gmapsLink = `https://www.google.com/maps?q=${lat},${lng}`;

      return (
        <a
          href={gmapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center text-xs font-medium text-blue-600 hover:underline"
        >
          <MapPin className="h-3.5 w-3.5 mr-1" />
          View Map
        </a>
      );
    },
  },
  {
    id: 'order_status',
    header: 'Ended With Order',
    cell: ({ row }) => {
      const { orders, no_order_reason, status } = row.original;

      if (status === 'ACTIVE' || status === 'ONGOING') {
        return <span className="text-muted-foreground">—</span>;
      }

      if (orders && orders.length > 0) {
        const orderNum = orders[0].order_number;
        return (
          <div className="flex flex-col gap-0.5">
            <span className="text-emerald-600 font-medium text-xs">Yes</span>
            <Link
              href={`/orders?search=${orderNum}`}
              className="text-xs font-mono inline-flex items-center text-blue-600 hover:underline"
            >
              {orderNum}
              <ExternalLink className="h-3 w-3 ml-1" />
            </Link>
          </div>
        );
      }

      return (
        <div className="flex flex-col gap-0.5">
          <span className="text-red-600 font-medium text-xs">No</span>
          {no_order_reason && (
            <span className="text-xs text-muted-foreground max-w-[160px] truncate" title={no_order_reason}>
              {no_order_reason}
            </span>
          )}
        </div>
      );
    },
  },
];
