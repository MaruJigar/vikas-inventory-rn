'use client';

import { useMemo, useState } from 'react';
import { MonthlySalesmanReport } from '@/types/api/attendance.types';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { RotateCcw, Search } from 'lucide-react';
import { DataTableEmpty } from '@/components/data-table/DataTableEmpty';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface Props {
  data?: MonthlySalesmanReport[];
  isLoading: boolean;
  onCellClick: (salesmanId: string, salesmanName: string, date: string) => void;
  onSalesmanClick: (salesmanId: string, salesmanName: string) => void;
}

export function CustomRangeView({ data, isLoading, onCellClick, onSalesmanClick }: Props) {
  const [search, setSearch] = useState('');

  const filteredRows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter((r) => r.salesman.full_name.toLowerCase().includes(q));
  }, [data, search]);

  if (isLoading) {
    return (
      <div className="bg-card rounded-lg border shadow-xs p-4 space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-card rounded-lg border shadow-xs">
        <DataTableEmpty
          message="No attendance records found."
          subMessage="No attendance records exist for the selected period."
        />
      </div>
    );
  }

  const daysHeader = (data[0]?.days || []).map((d) => {
    const dateObj = new Date(`${d.date}T00:00:00+05:30`);
    return {
      date: d.date,
      dayNum: new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
      }).format(dateObj),
      monthName: new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        month: 'short',
      }).format(dateObj),
    };
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3 shadow-xs">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter salesman..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-9"
          />
        </div>
        {search && (
          <Button variant="ghost" size="sm" onClick={() => setSearch('')}>
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
            Clear
          </Button>
        )}
      </div>

      <div className="bg-card rounded-lg border shadow-xs overflow-hidden">
        {filteredRows.length === 0 ? (
          <DataTableEmpty
            message="No matching salesmen."
            subMessage="Try a different search term."
            onResetFilters={() => setSearch('')}
          />
        ) : (
          <div className="overflow-x-auto w-full max-h-[70vh]">
            <Table>
              <TableHeader className="bg-muted/60 sticky top-0 z-10 backdrop-blur-xs">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-4 py-3 sticky left-0 bg-muted/95 border-r min-w-[200px] z-20 text-xs font-semibold uppercase tracking-wider">
                    Salesman
                  </TableHead>
                  {daysHeader.map((h, i) => (
                    <TableHead key={i} className="px-2 py-2.5 text-center border-r min-w-[64px]">
                      <div className="flex flex-col items-center">
                        <span className="text-muted-foreground font-normal text-[10px] uppercase leading-none">
                          {h.monthName}
                        </span>
                        <span className="font-bold text-sm leading-none mt-1">{h.dayNum}</span>
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map((salesmanRow) => (
                  <TableRow key={salesmanRow.salesman.id}>
                    <TableCell className="px-4 py-3 sticky left-0 bg-card border-r font-medium z-10">
                      <button
                        type="button"
                        className="hover:underline text-left outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                        onClick={() =>
                          onSalesmanClick(salesmanRow.salesman.id, salesmanRow.salesman.full_name)
                        }
                      >
                        {salesmanRow.salesman.full_name}
                      </button>
                      <div className="text-xs text-muted-foreground mt-1 font-normal flex gap-3">
                        <span>P: {salesmanRow.summary.present_days}</span>
                        <span>A: {salesmanRow.summary.absent_days}</span>
                      </div>
                    </TableCell>
                    {salesmanRow.days.map((day, i) => {
                      let badge = null;
                      let displayCount = '';

                      if (day.status === 'PRESENT') {
                        badge = <div className="w-3.5 h-3.5 rounded-full bg-green-500 shrink-0" title="Present" />;
                        displayCount = day.visit_count.toString();
                      } else if (day.status === 'ABSENT') {
                        badge = <div className="w-3.5 h-3.5 rounded-full border-2 border-red-500 shrink-0" title="Absent" />;
                        displayCount = '0';
                      } else if (day.status === 'HOLIDAY') {
                        badge = <div className="w-3 h-3 bg-amber-500 rotate-45 shrink-0" title="Holiday" />;
                        displayCount = '—';
                      } else {
                        badge = <div className="w-4 h-0.5 bg-slate-300 shrink-0" title="Non-working day" />;
                        displayCount = '—';
                      }

                      return (
                        <TableCell key={i} className="px-1 py-2 text-center border-r align-middle">
                          <button
                            type="button"
                            onClick={() =>
                              onCellClick(salesmanRow.salesman.id, salesmanRow.salesman.full_name, day.date)
                            }
                            className="w-full flex flex-col items-center justify-center gap-1 p-1.5 rounded-md transition-colors hover:bg-muted cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {badge}
                            <span className="text-xs font-medium text-foreground">{displayCount}</span>
                          </button>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
