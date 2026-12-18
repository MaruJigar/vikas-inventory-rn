'use client';

import React from 'react';
import { InventoryValuationTable } from './InventoryValuationTable';
import { useInventoryValuationQuery } from '@/hooks/analytics/useReportQueries';
import { InventoryReportItem } from '../types';
import { ReportExportButton } from '@/components/reporting/ReportExportButton';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DonutSummaryCard, HorizontalBarChartCard } from '@/components/charts/SimpleCharts';

export function InventoryValuationReport() {
  const { data: rawData, isLoading, isFetching, isError, error, refetch } = useInventoryValuationQuery();
  const data: InventoryReportItem[] = Array.isArray(rawData) ? rawData : [];

  const totalValue = data.reduce((acc, row) => acc + (row.stockValue || 0), 0);
  const totalAvailable = data.reduce((acc, row) => acc + (row.availableQuantity || 0), 0);
  const totalReserved = data.reduce((acc, row) => acc + (row.reservedQuantity || 0), 0);

  const exportColumns = [
    { header: 'Product Name', accessor: (r: InventoryReportItem) => r.productName },
    { header: 'SKU', accessor: (r: InventoryReportItem) => r.sku || '' },
    { header: 'Category', accessor: (r: InventoryReportItem) => r.categoryName || '' },
    { header: 'Available Quantity', accessor: (r: InventoryReportItem) => r.availableQuantity },
    { header: 'Reserved Quantity', accessor: (r: InventoryReportItem) => r.reservedQuantity },
    { header: 'MRP (INR)', accessor: (r: InventoryReportItem) => r.mrp },
    { header: 'Total Stock Value (INR)', accessor: (r: InventoryReportItem) => r.stockValue },
  ];

  const exportFilename = `inventory-valuation-snapshot-${new Date().toISOString().split('T')[0]}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded border border-amber-200">
          <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>
            Real-time warehouse stock snapshot. Historical ledger movement data is not stored in database.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <ReportExportButton
            data={data}
            columns={exportColumns}
            filename={exportFilename}
            disabled={isLoading || data.length === 0}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-card border rounded-lg shadow-xs">
          <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            Total Stock Valuation
          </div>
          <div className="text-2xl font-bold mt-1">
            ₹{totalValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Based on active product MRP</div>
        </div>

        <div className="p-4 bg-card border rounded-lg shadow-xs">
          <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            Available Units
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {totalAvailable.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">In stock and unreserved</div>
        </div>

        <div className="p-4 bg-card border rounded-lg shadow-xs">
          <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            Reserved Units
          </div>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            {totalReserved.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Allocated to pending orders</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <HorizontalBarChartCard
            title="Top Products by Stock Value"
            subtitle={data.length > 0 ? `Top ${Math.min(6, data.length)} items` : undefined}
            isLoading={isLoading}
            emptyText="No stock valuation data available."
            items={[...data]
              .sort((a, b) => Number(b.stockValue || 0) - Number(a.stockValue || 0))
              .map((item) => ({
                label: item.productName || item.sku || 'Unknown',
                value: Number(item.stockValue || 0),
                formattedValue: `₹${Number(item.stockValue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
              }))}
          />
        </div>
        <DonutSummaryCard
          title="Unit Allocation Mix"
          centerLabel="Total Units"
          centerValue={(totalAvailable + totalReserved).toLocaleString('en-IN')}
          isLoading={isLoading}
          segments={[
            { label: 'Available', value: totalAvailable, color: '#10B981' },
            { label: 'Reserved', value: totalReserved, color: '#F59E0B' },
          ]}
        />
      </div>

      <InventoryValuationTable
        data={data}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        error={error as Error | null}
        onRetry={refetch}
      />
    </div>
  );
}
