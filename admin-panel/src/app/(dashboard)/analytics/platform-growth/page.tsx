'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { ReportDateFilter, ReportingPeriod } from '@/features/analytics/shared/components/ReportDateFilter';
import { usePlatformGrowthQuery } from '@/hooks/analytics/useReportQueries';
import { ArrowLeft, UserCheck, Factory, Truck, Users, Clock, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReportExportButton } from '@/components/reporting/ReportExportButton';
import { DataTableError } from '@/components/data-table/DataTableError';

function formatMonthLabelIST(dateInput: string | Date): string {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return String(dateInput);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export default function PlatformGrowthPage() {
  const [period, setPeriod] = useState<ReportingPeriod>('yearly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data, isLoading, isFetching, isError, error, refetch } = usePlatformGrowthQuery({
    period,
    startDate,
    endDate,
  });

  const summary = data?.summary || {};

  return (
    <RoleGuard allowedRoles={PERMISSIONS.MANUFACTURERS_VIEW}>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <Link href="/analytics" className="text-muted-foreground hover:text-foreground transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <UserCheck className="w-6 h-6 text-blue-600" />
                  <h1 className="text-2xl font-bold tracking-tight">
                    Platform Growth &amp; Onboarding Report
                  </h1>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Report 1.3: Partner onboarding velocity, active entities, internal depots, and approval turnaround.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
                <RefreshCw className={`w-4 h-4 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <ReportExportButton
                data={[
                  { category: 'Manufacturers', total: summary.manufacturers?.total || 0, active: summary.manufacturers?.active || 0, inactive: summary.manufacturers?.inactive || 0 },
                  { category: 'Distributors', total: summary.distributors?.total || 0, active: summary.distributors?.active || 0, inactive: summary.distributors?.inactive || 0 },
                  { category: 'Salesmen', total: summary.salesmen?.total || 0, active: summary.salesmen?.active || 0, inactive: summary.salesmen?.inactive || 0 },
                ]}
                columns={[
                  { header: 'Entity Category', accessor: (r) => r.category },
                  { header: 'Total Registered', accessor: (r) => r.total },
                  { header: 'Active Count', accessor: (r) => r.active },
                  { header: 'Inactive Count', accessor: (r) => r.inactive },
                ]}
                filename={'platform-growth-summary-' + new Date().toISOString().split('T')[0]}
                disabled={isLoading || !data}
                label="Export Growth CSV"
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

          {isError ? (
            <DataTableError error={error as Error | null} onRetry={() => refetch()} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 bg-card border rounded-lg shadow-xs">
                  <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
                    <span>Manufacturers</span>
                    <Factory className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-2xl font-bold mt-2">
                    {summary.manufacturers?.total || 0}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    <span className="text-emerald-600 font-medium">{summary.manufacturers?.active || 0} Active</span> · {summary.manufacturers?.inactive || 0} Inactive
                  </div>
                </div>

                <div className="p-5 bg-card border rounded-lg shadow-xs">
                  <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
                    <span>Distributors</span>
                    <Truck className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-bold mt-2">
                    {summary.distributors?.total || 0}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    <span className="text-blue-600 font-medium">{summary.distributors?.internal || 0} Internal</span> · {summary.distributors?.external || 0} External
                  </div>
                </div>

                <div className="p-5 bg-card border rounded-lg shadow-xs">
                  <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
                    <span>Sales Field Force</span>
                    <Users className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-bold mt-2">
                    {summary.salesmen?.total || 0}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    <span className="text-emerald-600 font-medium">{summary.salesmen?.active || 0} Active</span> salesmen on field
                  </div>
                </div>

                <div className="p-5 bg-card border rounded-lg shadow-xs">
                  <div className="flex items-center justify-between text-muted-foreground text-xs font-medium uppercase tracking-wider">
                    <span>Approval Turnaround</span>
                    <Clock className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="text-2xl font-bold mt-2">
                    {summary.approvals?.avgTurnaroundHours || 0} hrs
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {summary.approvals?.approved || 0} approved · {summary.approvals?.pending || 0} pending
                  </div>
                </div>
              </div>

              <div className="p-5 bg-card border rounded-lg shadow-xs">
                <h3 className="font-semibold mb-3 text-sm">Monthly Entity Registration Summary</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-muted/40 rounded-lg">
                    <div className="text-xs font-semibold text-muted-foreground mb-2">Manufacturers Onboarded</div>
                    <div className="space-y-1.5 text-xs">
                      {data?.trends?.manufacturers && data.trends.manufacturers.length > 0 ? (
                        data.trends.manufacturers.map((t: { month: string; count: number }, i: number) => (
                          <div key={i} className="flex justify-between py-1 border-b">
                            <span className="text-muted-foreground">{formatMonthLabelIST(t.month)}</span>
                            <span className="font-semibold">+{t.count}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-muted-foreground">No recent data</div>
                      )}
                    </div>
                  </div>

                  <div className="p-4 bg-muted/40 rounded-lg">
                    <div className="text-xs font-semibold text-muted-foreground mb-2">Distributors Onboarded</div>
                    <div className="space-y-1.5 text-xs">
                      {data?.trends?.distributors && data.trends.distributors.length > 0 ? (
                        data.trends.distributors.map((t: { month: string; count: number }, i: number) => (
                          <div key={i} className="flex justify-between py-1 border-b">
                            <span className="text-muted-foreground">{formatMonthLabelIST(t.month)}</span>
                            <span className="font-semibold">+{t.count}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-muted-foreground">No recent data</div>
                      )}
                    </div>
                  </div>

                  <div className="p-4 bg-muted/40 rounded-lg">
                    <div className="text-xs font-semibold text-muted-foreground mb-2">Salesmen Registered</div>
                    <div className="space-y-1.5 text-xs">
                      {data?.trends?.salesmen && data.trends.salesmen.length > 0 ? (
                        data.trends.salesmen.map((t: { month: string; count: number }, i: number) => (
                          <div key={i} className="flex justify-between py-1 border-b">
                            <span className="text-muted-foreground">{formatMonthLabelIST(t.month)}</span>
                            <span className="font-semibold">+{t.count}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-muted-foreground">No recent data</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </AppLayout>
    </RoleGuard>
  );
}
