'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ColumnDef } from '@tanstack/react-table';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { ReportDateFilter, ReportingPeriod } from '@/features/analytics/shared/components/ReportDateFilter';
import { useSalesSummaryQuery } from '@/hooks/analytics/useReportQueries';
import { ReportExportButton } from '@/components/reporting/ReportExportButton';
import { DataTable } from '@/components/data-table/DataTable';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { ArrowLeft, TrendingUp, IndianRupee, ShoppingCart, Percent, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HorizontalBarChartCard } from '@/components/charts/SimpleCharts';

interface DistributorBreakdownItem {
  distributorId: string;
  distributorName: string;
  orderCount: number;
  totalRevenue: number;
}

export default function GlobalSalesPage() {
  const [period, setPeriod] = useState<ReportingPeriod>('monthly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data, isLoading, isFetching, isError, error, refetch } = useSalesSummaryQuery({
    period,
    startDate,
    endDate,
  });

  const summary = data?.summary || {};
  const distributorList: DistributorBreakdownItem[] = useMemo(
    () => (Array.isArray(data?.distributorBreakdown) ? data.distributorBreakdown : []),
    [data]
  );

  const columns = useMemo<ColumnDef<DistributorBreakdownItem>[]>(
    () => [
      {
        accessorKey: 'distributorName',
        header: ({ column }) => <DataTableColumnHeader title="Distributor Name" column={column} />,
        cell: ({ row }) => (
          <span className="font-medium text-foreground">{row.original.distributorName || '—'}</span>
        ),
      },
      {
        accessorKey: 'distributorId',
        header: 'Distributor ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">{row.original.distributorId || '—'}</span>
        ),
      },
      {
        accessorKey: 'orderCount',
        header: ({ column }) => <DataTableColumnHeader title="Order Count" column={column} align="right" />,
        cell: ({ row }) => (
          <div className="text-right font-medium">
            {Number(row.original.orderCount || 0).toLocaleString()}
          </div>
        ),
      },
      {
        accessorKey: 'totalRevenue',
        header: ({ column }) => (
          <DataTableColumnHeader title="Total Revenue (₹)" column={column} align="right" />
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono font-semibold text-foreground">
            ₹
            {Number(row.original.totalRevenue || 0).toLocaleString('en-IN', {
              maximumFractionDigits: 2,
            })}
          </div>
        ),
      },
    ],
    []
  );

  const exportColumns = [
    { header: 'Distributor Name', accessor: (r: DistributorBreakdownItem) => r.distributorName },
    { header: 'Distributor ID', accessor: (r: DistributorBreakdownItem) => r.distributorId },
    { header: 'Order Count', accessor: (r: DistributorBreakdownItem) => r.orderCount },
    { header: 'Total Revenue (INR)', accessor: (r: DistributorBreakdownItem) => r.totalRevenue },
  ];

  const exportFilename = `global-sales-distributors-${period}-${startDate || 'current'}`;

  return (
    <RoleGuard allowedRoles={PERMISSIONS.MANUFACTURERS_VIEW} requiredPermission="analytics:view">
      <AppLayout>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
            <div className="flex items-center space-x-4">
              <Link href="/analytics" className="text-muted-foreground hover:text-foreground transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-6 h-6 text-emerald-600" />
                  <h1 className="text-lg font-semibold tracking-tight">
                    Global Sales &amp; GMV Summary
                  </h1>
                </div>
                <p className="text-xs text-muted-foreground">
                  Report 1.2: Platform-wide gross merchandise value, net sales, tax liability, and discounts.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
                <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <ReportExportButton
                data={distributorList}
                columns={exportColumns}
                filename={exportFilename}
                disabled={isLoading || distributorList.length === 0}
                label="Export Distributors CSV"
              />
            </div>
          </div>

          <ReportDateFilter
            period={period}
            startDate={startDate}
            endDate={endDate}
            onPeriodChange={(p) => setPeriod(p)}
            onDateChange={(start, end) => {
              setStartDate(start);
              setEndDate(end);
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-card border rounded-lg shadow-xs">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
                <span>Gross GMV</span>
                <IndianRupee className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold mt-2">
                ₹{Number(summary.grossSales || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Total before discounts &amp; tax</div>
            </div>

            <div className="p-5 bg-card border rounded-lg shadow-xs">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
                <span>Net Revenue</span>
                <TrendingUp className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold mt-2">
                ₹{Number(summary.netSales || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Final billed revenue</div>
            </div>

            <div className="p-5 bg-card border rounded-lg shadow-xs">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
                <span>Total Tax (GST)</span>
                <Percent className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold mt-2">
                ₹{Number(summary.totalGst || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Collected tax liability</div>
            </div>

            <div className="p-5 bg-card border rounded-lg shadow-xs">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
                <span>Total Orders</span>
                <ShoppingCart className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-bold mt-2">
                {Number(summary.totalOrders || 0).toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {Number(summary.totalQuantity || 0).toLocaleString()} units sold
              </div>
            </div>
          </div>

          <HorizontalBarChartCard
            title="Top Distributors by Revenue"
            subtitle={distributorList.length > 0 ? `Top ${Math.min(6, distributorList.length)}` : undefined}
            isLoading={isLoading}
            emptyText="No distributor sales data for this period."
            items={[...distributorList]
              .sort((a, b) => Number(b.totalRevenue || 0) - Number(a.totalRevenue || 0))
              .map((d) => ({
                label: d.distributorName || 'Unknown Distributor',
                value: Number(d.totalRevenue || 0),
                formattedValue: `₹${Number(d.totalRevenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
              }))}
          />

          <DataTable
            columns={columns}
            data={distributorList}
            clientSide
            isLoading={isLoading}
            isFetching={isFetching}
            isError={isError}
            error={error as Error | null}
            onRetry={refetch}
            initialColumnVisibility={{ distributorId: false }}
            searchPlaceholder="Search distributor..."
            emptyMessage="No distributor sales data found."
            emptySubMessage="Try adjusting the selected date range or period."
          />
        </div>
      </AppLayout>
    </RoleGuard>
  );
}
