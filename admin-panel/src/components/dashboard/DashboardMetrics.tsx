'use client';

import { DashboardResponse, OrdersAnalyticsDto } from '@/types/api/analytics.types';
import { Card, CardContent } from '@/components/ui/card';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Package,
  ShoppingCart,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { AnalyticsRevenueTrendChart } from '@/features/orders/components/analytics/analytics-revenue-trend-chart';
import { DonutSummaryCard } from '@/components/charts/SimpleCharts';

interface DashboardMetricsProps {
  data: DashboardResponse;
  ordersAnalytics?: OrdersAnalyticsDto;
  isOrdersLoading?: boolean;
}

const STATUS_CHART_COLORS = [
  '#2F6BFF',
  '#10B981',
  '#F59E0B',
  '#6366F1',
  '#06B6D4',
  '#EF4444',
];

export function DashboardMetrics({
  data,
  ordersAnalytics,
  isOrdersLoading = false,
}: DashboardMetricsProps) {
  const noOrderVisits = Math.max(
    0,
    data.visits.completedCount - data.visits.productiveCount,
  );
  const conversionRate =
    data.visits.completedCount > 0
      ? Math.round((data.visits.productiveCount / data.visits.completedCount) * 100)
      : 0;
  const avgOrderValue =
    data.orders.totalOrders > 0
      ? Math.round(data.orders.totalValue / data.orders.totalOrders)
      : 0;

  const statusDistribution = ordersAnalytics?.statusDistribution || [];
  const totalOrdersInDist = statusDistribution.reduce((sum, s) => sum + s.count, 0);

  const donutSegments =
    statusDistribution.length > 0
      ? statusDistribution.slice(0, 5).map((s, idx) => ({
          label: s.status.replace(/_/g, ' '),
          value: s.count,
          color: STATUS_CHART_COLORS[idx % STATUS_CHART_COLORS.length],
        }))
      : [
          { label: 'Productive Visits', value: data.visits.productiveCount, color: '#2F6BFF' },
          { label: 'No Order Visits', value: noOrderVisits, color: '#F59E0B' },
        ];

  const donutCenterVal =
    statusDistribution.length > 0
      ? totalOrdersInDist.toLocaleString('en-IN')
      : `${conversionRate}%`;
  const donutCenterLbl = statusDistribution.length > 0 ? 'Orders' : 'Conversion';

  return (
    <div className="space-y-2.5">
      {/* Row 1: Field Activity & Orders (5 compact KPI tiles) */}
      <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        <Card className="shadow-xs">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span className="truncate">Checked In Today</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-foreground mt-1">
              {data.workingDay.activeCount}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span className="truncate">Completed Visits</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-foreground mt-1">
              {data.visits.completedCount}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span className="truncate">No Order Visits</span>
              <XCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-foreground mt-1">
              {noOrderVisits}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span className="truncate">Conversion Rate</span>
              <TrendingUp className="h-3.5 w-3.5 text-primary shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-foreground mt-1">
              {conversionRate}%
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs col-span-2 sm:col-span-1">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span className="truncate">Orders Today</span>
              <ShoppingCart className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-foreground mt-1">
              {data.orders.totalOrders}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Fulfillment, Inventory & Governance (6 compact KPI tiles) */}
      <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="shadow-xs">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span className="truncate">Avg Order Value</span>
              <ShoppingCart className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-foreground mt-1">
              ₹{avgOrderValue.toLocaleString('en-IN')}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span className="truncate">Pending Dispatch</span>
              <Package className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-foreground mt-1">
              {data.fulfillment.pendingDeliveryCount}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span className="truncate">Partial Deliveries</span>
              <Package className="h-3.5 w-3.5 text-primary shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-foreground mt-1">
              {data.fulfillment.partiallyDeliveredCount}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-red-600 dark:text-red-400">
              <span className="truncate">Low Stock Items</span>
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-red-600 dark:text-red-400 mt-1">
              {data.inventory.lowStockItemsCount}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-amber-600 dark:text-amber-400">
              <span className="truncate">Backorders</span>
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
              {data.backorders.totalBackorders}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span className="truncate">Pending Approvals</span>
              <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </div>
            <div className="text-xl font-bold tabular-nums text-foreground mt-1">
              {data.approvals.pendingRequestsCount}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Compact Charts Row fitting 13-inch viewport */}
      <div className="grid gap-2.5 grid-cols-1 lg:grid-cols-3 items-stretch">
        <div className="lg:col-span-2">
          <AnalyticsRevenueTrendChart
            data={ordersAnalytics?.trends}
            isLoading={isOrdersLoading}
            compact
          />
        </div>
        <DonutSummaryCard
          title={statusDistribution.length > 0 ? 'Order Status Mix' : 'Visit Conversion'}
          subtitle="Live snapshot"
          centerLabel={donutCenterLbl}
          centerValue={donutCenterVal}
          segments={donutSegments}
          isLoading={isOrdersLoading}
        />
      </div>
    </div>
  );
}
