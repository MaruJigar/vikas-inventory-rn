'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ColumnDef } from '@tanstack/react-table';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { useBackgroundJobsQuery } from '@/hooks/analytics/useReportQueries';
import {
  ArrowLeft,
  Server,
  RefreshCw,
  CheckCircle2,
  AlertOctagon,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ReportExportButton } from '@/components/reporting/ReportExportButton';
import { DataTable } from '@/components/data-table/DataTable';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { formatDate } from '@/lib/utils';
import { DonutSummaryCard, HorizontalBarChartCard } from '@/components/charts/SimpleCharts';

interface JobBreakdownRow {
  jobType: string;
  count: number;
  completedCount?: number;
  failedCount?: number;
  avgDurationSeconds?: number;
}

interface BackgroundJobRow {
  id: string;
  jobType: string;
  status: string;
  attempts: number;
  failedAt?: string;
  createdAt?: string;
  errorMessage?: string;
}

export default function BackgroundJobsPage() {
  const { data, isLoading, isFetching, isError, error, refetch } = useBackgroundJobsQuery({
    limit: 100,
  });
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const rawSummary = data?.summary || {};
  const totalJobs = Number(rawSummary.totalJobs || 0);
  const completedJobs = Number(rawSummary.completed ?? rawSummary.completedJobs ?? 0);
  const failedJobs = Number(rawSummary.failed ?? rawSummary.failedJobs ?? 0);
  const pendingJobs = Number(rawSummary.pending ?? rawSummary.pendingJobs ?? 0);
  const processingJobs = Number(rawSummary.processing ?? rawSummary.processingJobs ?? 0);
  const avgDurationSeconds = Number(
    rawSummary.averageDurationSeconds ?? rawSummary.avgExecutionDurationSeconds ?? 0
  );
  const successRate =
    rawSummary.successRatePercentage ??
    (totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 0);

  const breakdownRows = useMemo<JobBreakdownRow[]>(() => {
    const rawList = Array.isArray(data?.typeBreakdown)
      ? data.typeBreakdown
      : Array.isArray(data?.jobTypeDistribution)
        ? data.jobTypeDistribution
        : [];
    return rawList.map((item: Record<string, unknown>) => ({
      jobType: String(item.jobType || item.job_type || 'UNKNOWN'),
      count: Number(item.totalCount ?? item.count ?? 0),
      completedCount: item.completedCount !== undefined ? Number(item.completedCount) : undefined,
      failedCount: item.failedCount !== undefined ? Number(item.failedCount) : undefined,
      avgDurationSeconds:
        item.avgDurationSeconds !== undefined ? Number(item.avgDurationSeconds) : undefined,
    }));
  }, [data]);

  const jobRows = useMemo<BackgroundJobRow[]>(() => {
    const source = Array.isArray(data?.data)
      ? data.data
      : Array.isArray(data?.recentFailures)
        ? data.recentFailures
        : [];
    return source.map((j: Record<string, unknown>) => ({
      id: String(j.id ?? ''),
      jobType: String(j.jobType || j.job_type || 'UNKNOWN'),
      status: String(j.status || (j.failedAt ? 'FAILED' : 'COMPLETED')),
      attempts: Number(j.attempts ?? 0),
      failedAt: (j.failedAt || j.completed_at || j.updated_at || j.created_at) as string | undefined,
      createdAt: j.created_at as string | undefined,
      errorMessage: String(j.errorMessage || j.error_message || ''),
    }));
  }, [data]);

  const filteredJobRows = useMemo(() => {
    if (statusFilter === 'ALL') return jobRows;
    return jobRows.filter((j) => j.status === statusFilter);
  }, [jobRows, statusFilter]);

  const breakdownColumns = useMemo<ColumnDef<JobBreakdownRow>[]>(
    () => [
      {
        accessorKey: 'jobType',
        header: ({ column }) => <DataTableColumnHeader title="Job Type" column={column} />,
        cell: ({ row }) => (
          <span className="font-mono font-medium text-xs">{row.original.jobType}</span>
        ),
      },
      {
        accessorKey: 'count',
        header: ({ column }) => <DataTableColumnHeader title="Total Enqueued" column={column} align="right" />,
        cell: ({ row }) => <div className="text-right font-semibold">{row.original.count}</div>,
      },
    ],
    []
  );

  const jobColumns = useMemo<ColumnDef<BackgroundJobRow>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Job ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground truncate block max-w-[110px]" title={row.original.id}>
            {row.original.id}
          </span>
        ),
      },
      {
        accessorKey: 'jobType',
        header: ({ column }) => <DataTableColumnHeader title="Job Type" column={column} />,
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">{row.original.jobType}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: ({ column }) => <DataTableColumnHeader title="Status" column={column} />,
        cell: ({ row }) => {
          const s = row.original.status;
          const cls =
            s === 'COMPLETED'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : s === 'FAILED'
                ? 'bg-red-50 text-red-700 border-red-200'
                : s === 'PROCESSING'
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200';
          return (
            <Badge variant="outline" className={cls}>
              {s}
            </Badge>
          );
        },
      },
      {
        accessorKey: 'attempts',
        header: ({ column }) => <DataTableColumnHeader title="Attempts" column={column} align="right" />,
        cell: ({ row }) => <div className="text-right text-xs">{row.original.attempts}</div>,
      },
      {
        accessorKey: 'failedAt',
        header: ({ column }) => <DataTableColumnHeader title="Timestamp (IST)" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {formatDate(row.original.failedAt)}
          </span>
        ),
      },
      {
        accessorKey: 'errorMessage',
        header: 'Error / Trace',
        cell: ({ row }) => (
          <span
            className="text-xs font-mono text-destructive block max-w-[320px] truncate"
            title={row.original.errorMessage || undefined}
          >
            {row.original.errorMessage || '—'}
          </span>
        ),
      },
    ],
    []
  );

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
                  <Server className="w-6 h-6 text-rose-600" />
                  <h1 className="text-lg font-semibold tracking-tight">
                    Background Job Performance &amp; Queue Health
                  </h1>
                </div>
                <p className="text-xs text-muted-foreground">
                  Report 1.5: Database-backed asynchronous jobs, latency, retry distribution, and job traces.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
                <RefreshCw className={`w-4 h-4 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <ReportExportButton
                data={breakdownRows}
                columns={[
                  { header: 'Job Type', accessor: (r) => r.jobType },
                  { header: 'Total Enqueued', accessor: (r) => r.count },
                ]}
                filename={'background-jobs-performance-' + new Date().toISOString().split('T')[0]}
                disabled={isLoading || breakdownRows.length === 0}
                label="Export Metrics CSV"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 bg-card border rounded-lg shadow-xs">
              <div className="text-xs text-muted-foreground font-medium uppercase">Total Jobs Enqueued</div>
              <div className="text-2xl font-bold mt-1">{totalJobs}</div>
              <div className="text-xs text-muted-foreground mt-1">Lifecycle count</div>
            </div>

            <div className="p-4 bg-card border rounded-lg shadow-xs">
              <div className="text-xs text-muted-foreground font-medium uppercase">Completed Jobs</div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">{completedJobs}</div>
              <div className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {successRate}% success rate
              </div>
            </div>

            <div className="p-4 bg-card border rounded-lg shadow-xs">
              <div className="text-xs text-muted-foreground font-medium uppercase">Failed Jobs</div>
              <div className="text-2xl font-bold text-rose-600 mt-1">{failedJobs}</div>
              <div className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                <AlertOctagon className="w-3.5 h-3.5" /> Requires attention
              </div>
            </div>

            <div className="p-4 bg-card border rounded-lg shadow-xs">
              <div className="text-xs text-muted-foreground font-medium uppercase">Pending / In Flight</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">
                {pendingJobs + processingJobs}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {processingJobs} active workers
              </div>
            </div>

            <div className="p-4 bg-card border rounded-lg shadow-xs">
              <div className="text-xs text-muted-foreground font-medium uppercase">Avg Execution Latency</div>
              <div className="text-2xl font-bold text-indigo-600 mt-1">
                {avgDurationSeconds}s
              </div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Execution duration
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <HorizontalBarChartCard
                title="Jobs Enqueued by Type"
                isLoading={isLoading}
                emptyText="No job breakdown available."
                items={[...breakdownRows]
                  .sort((a, b) => b.count - a.count)
                  .map((r) => ({
                    label: r.jobType,
                    value: r.count,
                  }))}
              />
            </div>
            <DonutSummaryCard
              title="Job Lifecycle Mix"
              centerLabel="Total Jobs"
              centerValue={totalJobs.toLocaleString('en-IN')}
              isLoading={isLoading}
              segments={[
                { label: 'Completed', value: completedJobs, color: '#10B981' },
                { label: 'Pending / Active', value: pendingJobs + processingJobs, color: '#F59E0B' },
                { label: 'Failed', value: failedJobs, color: '#EF4444' },
              ]}
            />
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Job Type Performance Breakdown</h2>
            <DataTable
              columns={breakdownColumns}
              data={breakdownRows}
              clientSide
              isLoading={isLoading}
              isFetching={isFetching}
              isError={isError}
              error={error as Error | null}
              onRetry={refetch}
              searchPlaceholder="Search job type..."
              emptyMessage="No job types recorded."
            />
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Recent Job Executions &amp; Failures</h2>
            <DataTable
              columns={jobColumns}
              data={filteredJobRows}
              clientSide
              isLoading={isLoading}
              isFetching={isFetching}
              isError={isError}
              error={error as Error | null}
              onRetry={refetch}
              searchPlaceholder="Search job type, ID, or error..."
              filters={
                <Select
                  value={statusFilter}
                  onValueChange={(val) => setStatusFilter(val || 'ALL')}
                >
                  <SelectTrigger className="h-9 w-[160px] bg-background">
                    <SelectValue placeholder="All Statuses">
                      {statusFilter === 'ALL' ? 'All Statuses' : statusFilter}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="PENDING">PENDING</SelectItem>
                    <SelectItem value="PROCESSING">PROCESSING</SelectItem>
                    <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                    <SelectItem value="FAILED">FAILED</SelectItem>
                  </SelectContent>
                </Select>
              }
              hasActiveFilters={statusFilter !== 'ALL'}
              onResetFilters={() => setStatusFilter('ALL')}
              emptyMessage="No background jobs recorded."
              emptySubMessage="Zero recent job executions match the current filter."
            />
          </div>
        </div>
      </AppLayout>
    </RoleGuard>
  );
}
