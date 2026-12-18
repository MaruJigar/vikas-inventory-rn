'use client';

import React, { useState } from 'react';
import { SalesSummaryTable } from './SalesSummaryTable';
import { ReportDateFilter, ReportingPeriod } from '@/features/analytics/shared/components/ReportDateFilter';
import { useSalesSummaryQuery } from '@/hooks/analytics/useReportQueries';
import { SalesReportItem } from '../types';
import { ReportExportButton } from '@/components/reporting/ReportExportButton';
import { IndianRupee, ShoppingCart, Percent, TrendingUp, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HorizontalBarChartCard } from '@/components/charts/SimpleCharts';

export function SalesSummaryReport() {
  const [period, setPeriod] = useState<ReportingPeriod>('monthly');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const { data: reportData, isLoading, isFetching, isError, error, refetch } = useSalesSummaryQuery({
    period,
    startDate,
    endDate,
  });

  const summary = reportData?.summary || {
    totalOrders: 0,
    totalQuantity: 0,
    grossSales: 0,
    totalDiscounts: 0,
    totalGst: 0,
    netSales: 0,
  };

  const items: SalesReportItem[] = Array.isArray(reportData?.items)
    ? reportData.items
    : Array.isArray(reportData)
      ? reportData
      : [];

  const exportColumns = [
    { header: 'Product Name', accessor: (r: SalesReportItem) => r.productName },
    { header: 'SKU', accessor: (r: SalesReportItem) => r.sku || '' },
    { header: 'Category', accessor: (r: SalesReportItem) => r.categoryName || '' },
    { header: 'Quantity Sold', accessor: (r: SalesReportItem) => r.quantitySold },
    { header: 'Gross Line Amount (INR)', accessor: (r: SalesReportItem) => r.grossAmount ?? r.totalRevenue },
    { header: 'Net Revenue (INR)', accessor: (r: SalesReportItem) => r.totalRevenue },
  ];

  const exportFilename = `sales-summary-${period}-${startDate || 'current'}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-sm text-muted-foreground">
          Showing data for selected financial cycle and date boundaries.
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <ReportExportButton
            data={items}
            columns={exportColumns}
            filename={exportFilename}
            disabled={isLoading || items.length === 0}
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
        <div className="p-4 bg-card border rounded-lg shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
            <span>Net Sales Revenue</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold mt-2">
            ₹{Number(summary.netSales || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Gross: ₹{Number(summary.grossSales || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </div>

        <div className="p-4 bg-card border rounded-lg shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
            <span>Total Units Sold</span>
            <ShoppingCart className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold mt-2">
            {Number(summary.totalQuantity || 0).toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Across {Number(summary.totalOrders || 0).toLocaleString()} orders
          </div>
        </div>

        <div className="p-4 bg-card border rounded-lg shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
            <span>Discounts Passed</span>
            <Percent className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold mt-2">
            ₹{Number(summary.totalDiscounts || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Standard, cash &amp; special</div>
        </div>

        <div className="p-4 bg-card border rounded-lg shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
            <span>GST Amount</span>
            <IndianRupee className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold mt-2">
            ₹{Number(summary.totalGst || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Total tax component</div>
        </div>
      </div>

      <HorizontalBarChartCard
        title="Top Products by Net Revenue"
        subtitle={items.length > 0 ? `Top ${Math.min(6, items.length)} of ${items.length}` : undefined}
        isLoading={isLoading}
        emptyText="No product sales data for this period."
        items={[...items]
          .sort((a, b) => Number(b.totalRevenue || 0) - Number(a.totalRevenue || 0))
          .map((item) => ({
            label: item.productName || item.sku || 'Unknown Product',
            value: Number(item.totalRevenue || 0),
            formattedValue: `₹${Number(item.totalRevenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
          }))}
      />

      <SalesSummaryTable
        data={items}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        error={error as Error | null}
        onRetry={refetch}
      />
    </div>
  );
}
