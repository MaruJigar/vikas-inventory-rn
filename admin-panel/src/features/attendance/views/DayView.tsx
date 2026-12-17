'use client';

import { useMemo, useState } from 'react';
import { DailyAttendanceResponse, DailySalesmanReport } from '@/types/api/attendance.types';
import { DataTable } from '@/components/data-table/DataTable';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { ColumnDef } from '@tanstack/react-table';
import { AttendanceStatusBadge } from '../status-badges';
import { formatDuration, formatKolkataTime } from '@/lib/utils/date';
import { Eye, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Props {
  data?: DailyAttendanceResponse;
  dateStr: string;
  isLoading: boolean;
  isFetching?: boolean;
  isError: boolean;
  error: Error | null;
  onRetry?: () => void;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onViewTimeline?: (salesmanId: string, salesmanName: string, date: string) => void;
}

export function DayView({
  data,
  dateStr,
  isLoading,
  isFetching,
  isError,
  error,
  onRetry,
  onPageChange,
  onLimitChange,
  onViewTimeline,
}: Props) {
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filteredData = useMemo(() => {
    if (!data?.data) return data;
    const q = localSearch.trim().toLowerCase();
    const rows = data.data.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (q && !(item.salesman?.full_name || '').toLowerCase().includes(q)) return false;
      return true;
    });
    return { ...data, data: rows };
  }, [data, localSearch, statusFilter]);

  const columns: ColumnDef<DailySalesmanReport>[] = useMemo(
    () => [
      {
        id: 'salesman',
        accessorFn: (row) => row.salesman.full_name,
        header: ({ column }) => <DataTableColumnHeader title="Salesman" column={column} />,
        cell: ({ row }) => (
          <span className="font-medium text-foreground">{row.original.salesman.full_name}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: ({ column }) => <DataTableColumnHeader title="Attendance" column={column} />,
        cell: ({ row }) => <AttendanceStatusBadge status={row.original.status} />,
      },
      {
        id: 'check_in',
        accessorFn: (row) => row.attendance?.check_in_at ?? '',
        header: ({ column }) => <DataTableColumnHeader title="Check-In" column={column} />,
        cell: ({ row }) => {
          const atnd = row.original.attendance;
          if (!atnd) return <span className="text-muted-foreground">—</span>;
          return <span className="whitespace-nowrap">{formatKolkataTime(atnd.check_in_at)}</span>;
        },
      },
      {
        id: 'check_out',
        accessorFn: (row) => row.attendance?.check_out_at ?? '',
        header: ({ column }) => <DataTableColumnHeader title="Check-Out" column={column} />,
        cell: ({ row }) => {
          const atnd = row.original.attendance;
          if (!atnd || !atnd.check_out_at) return <span className="text-muted-foreground">—</span>;
          return <span className="whitespace-nowrap">{formatKolkataTime(atnd.check_out_at)}</span>;
        },
      },
      {
        id: 'visits',
        accessorFn: (row) => row.visits.count,
        header: ({ column }) => <DataTableColumnHeader title="Visits" column={column} />,
        cell: ({ row }) => <span className="font-semibold">{row.original.visits.count}</span>,
      },
      {
        id: 'duration',
        accessorFn: (row) => row.attendance?.duration_minutes ?? 0,
        header: ({ column }) => <DataTableColumnHeader title="Duration" column={column} />,
        cell: ({ row }) => {
          const atnd = row.original.attendance;
          if (!atnd) return <span className="text-muted-foreground">—</span>;
          return <span>{formatDuration(atnd.duration_minutes)}</span>;
        },
      },
      {
        id: 'location',
        header: 'Location',
        cell: ({ row }) => {
          const atnd = row.original.attendance;
          if (!atnd || !atnd.check_in_location) return <span className="text-muted-foreground">—</span>;
          return (
            <div className="flex items-center text-muted-foreground text-xs font-mono">
              <MapPin className="w-3 h-3 mr-1" />
              {atnd.check_in_location.latitude.toFixed(4)}, {atnd.check_in_location.longitude.toFixed(4)}
            </div>
          );
        },
      },
      ...(onViewTimeline
        ? [
            {
              id: 'actions',
              enableHiding: false,
              header: () => (
                <div className="text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Actions
                </div>
              ),
              cell: ({ row }: { row: { original: DailySalesmanReport } }) => (
                <div className="flex justify-end">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() =>
                            onViewTimeline(
                              row.original.salesman.id,
                              row.original.salesman.full_name,
                              dateStr
                            )
                          }
                          aria-label="View daily activity timeline"
                        />
                      }
                    >
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>View daily activity</TooltipContent>
                  </Tooltip>
                </div>
              ),
            } satisfies ColumnDef<DailySalesmanReport>,
          ]
        : []),
    ],
    [dateStr, onViewTimeline]
  );

  const statusLabel =
    statusFilter === 'PRESENT'
      ? 'Present'
      : statusFilter === 'ABSENT'
        ? 'Absent'
        : statusFilter === 'HOLIDAY'
          ? 'Holiday'
          : 'All Statuses';

  const hasActiveFilters = Boolean(localSearch || statusFilter !== 'ALL');

  return (
    <DataTable
      columns={columns}
      data={filteredData as any}
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      error={error}
      onRetry={onRetry}
      onRefresh={onRetry}
      searchQuery={localSearch}
      onSearchChange={setLocalSearch}
      searchPlaceholder="Search salesman name..."
      filters={
        <Select
          value={statusFilter}
          onValueChange={(val) => setStatusFilter(val || 'ALL')}
        >
          <SelectTrigger className="h-8 w-[150px] bg-background text-xs">
            <SelectValue placeholder="All Statuses">{statusLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            <SelectItem value="PRESENT">Present</SelectItem>
            <SelectItem value="ABSENT">Absent</SelectItem>
            <SelectItem value="HOLIDAY">Holiday</SelectItem>
          </SelectContent>
        </Select>
      }
      hasActiveFilters={hasActiveFilters}
      onResetFilters={() => {
        setLocalSearch('');
        setStatusFilter('ALL');
      }}
      onPageChange={onPageChange}
      onLimitChange={onLimitChange}
    />
  );
}
