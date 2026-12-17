'use client';

import { Suspense, useState, useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { Skeleton } from '@/components/ui/skeleton';
import { toKolkataDateString } from '@/lib/utils/date';
import {
  useAttendanceSummary,
  useDailyAttendance,
  useMonthlyAttendance,
} from '@/hooks/attendance/useAttendance';
import { ReportPeriod, ReportPeriodSelector } from '@/features/attendance/ReportPeriodSelector';
import { AttendanceSummaryCards } from '@/features/attendance/AttendanceSummaryCards';
import { DayView } from '@/features/attendance/views/DayView';
import { WeekView } from '@/features/attendance/views/WeekView';
import { MonthCalendarView } from '@/features/attendance/views/MonthCalendarView';
import { CustomRangeView } from '@/features/attendance/views/CustomRangeView';
import { YearView } from '@/features/attendance/views/YearView';
import { DailyActivityDrawer } from '@/features/attendance/DailyActivityDrawer';
import { SalesmanMonthlyDrawer } from '@/features/attendance/SalesmanMonthlyDrawer';

function AttendancePageContent() {
  const [period, setPeriod] = useState<ReportPeriod>('day');
  const [date, setDate] = useState<Date>(new Date());

  const [customStart, setCustomStart] = useState<Date>(
    new Date(new Date().setDate(new Date().getDate() - 7))
  );
  const [customEnd, setCustomEnd] = useState<Date>(new Date());

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [timelineSalesman, setTimelineSalesman] = useState<{
    id: string;
    name: string;
    date: string;
  } | null>(null);
  const [monthlySalesman, setMonthlySalesman] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const { startDateStr, endDateStr, dateStr, monthStr, yearStr } = useMemo(() => {
    let start = '';
    let end = '';
    let singleDate = '';
    let month = '';
    let year = '';

    if (period === 'day') {
      singleDate = toKolkataDateString(date);
      start = singleDate;
      end = singleDate;
    } else if (period === 'month') {
      month = (date.getMonth() + 1).toString().padStart(2, '0');
      year = date.getFullYear().toString();
      start = toKolkataDateString(new Date(date.getFullYear(), date.getMonth(), 1));
      end = toKolkataDateString(new Date(date.getFullYear(), date.getMonth() + 1, 0));
    } else if (period === 'week') {
      const d = new Date(date);
      const day = d.getDay() || 7;
      d.setDate(d.getDate() - day + 1);
      start = toKolkataDateString(d);

      const endD = new Date(d);
      endD.setDate(d.getDate() + 6);
      end = toKolkataDateString(endD);
    } else if (period === 'year') {
      year = date.getFullYear().toString();
      start = toKolkataDateString(new Date(date.getFullYear(), 0, 1));
      end = toKolkataDateString(new Date(date.getFullYear(), 11, 31));
    } else if (period === 'custom') {
      start = toKolkataDateString(customStart);
      end = toKolkataDateString(customEnd);
    }

    return {
      startDateStr: start,
      endDateStr: end,
      dateStr: singleDate,
      monthStr: month,
      yearStr: year,
    };
  }, [period, date, customStart, customEnd]);

  const summaryParams =
    period === 'day'
      ? { date: dateStr }
      : period === 'month'
        ? { month: monthStr, year: yearStr }
        : { startDate: startDateStr, endDate: endDateStr };

  const { data: summaryData, isLoading: isLoadingSummary, refetch: refetchSummary } = useAttendanceSummary(summaryParams);

  const {
    data: dailyData,
    isLoading: isLoadingDaily,
    isFetching: isFetchingDaily,
    isError: isErrorDaily,
    error: errorDaily,
    refetch: refetchDaily,
  } = useDailyAttendance(period === 'day' ? { date: dateStr, page, limit } : undefined);

  const { data: monthlyData, isLoading: isLoadingMonthly } = useMonthlyAttendance(
    period !== 'day' ? summaryParams : undefined
  );

  return (
    <AppLayout>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight">Attendance &amp; Field Activity</h1>
            <p className="text-xs text-muted-foreground hidden sm:inline">
              Monitor salesman check-ins, field activities, and coverage.
            </p>
          </div>
        </div>

        <ReportPeriodSelector
          period={period}
          onPeriodChange={(p) => {
            setPeriod(p);
            setPage(1);
          }}
          date={date}
          onDateChange={(d) => {
            setDate(d);
            setPage(1);
          }}
          startDate={customStart}
          endDate={customEnd}
          onDateRangeChange={(start, end) => {
            setCustomStart(start);
            setCustomEnd(end);
            setPage(1);
          }}
        />

        <AttendanceSummaryCards
          summary={summaryData}
          isLoading={isLoadingSummary}
          totalSalesmen={period === 'day' ? dailyData?.summary?.salesmen : undefined}
        />

        {period === 'day' && (
          <DayView
            data={dailyData}
            dateStr={dateStr}
            isLoading={isLoadingDaily}
            isFetching={isFetchingDaily}
            isError={isErrorDaily}
            error={errorDaily as Error | null}
            onRetry={() => {
              refetchDaily();
              refetchSummary();
            }}
            onPageChange={setPage}
            onLimitChange={(newLimit) => {
              setLimit(newLimit);
              setPage(1);
            }}
            onViewTimeline={(id, name, d) => setTimelineSalesman({ id, name, date: d })}
          />
        )}

        {period === 'week' && (
          <WeekView
            data={monthlyData}
            isLoading={isLoadingMonthly}
            onCellClick={(id, name, d) => setTimelineSalesman({ id, name, date: d })}
            onSalesmanClick={(id, name) => setMonthlySalesman({ id, name })}
          />
        )}

        {period === 'month' && (
          <MonthCalendarView
            data={monthlyData}
            isLoading={isLoadingMonthly}
            onCellClick={(id, name, d) => setTimelineSalesman({ id, name, date: d })}
            onSalesmanClick={(id, name) => setMonthlySalesman({ id, name })}
          />
        )}

        {period === 'custom' && (
          <CustomRangeView
            data={monthlyData}
            isLoading={isLoadingMonthly}
            onCellClick={(id, name, d) => setTimelineSalesman({ id, name, date: d })}
            onSalesmanClick={(id, name) => setMonthlySalesman({ id, name })}
          />
        )}

        {period === 'year' && (
          <YearView
            data={monthlyData}
            isLoading={isLoadingMonthly}
            year={date.getFullYear()}
            onMonthClick={(monthIndex) => {
              const newDate = new Date(date);
              newDate.setMonth(monthIndex);
              setDate(newDate);
              setPeriod('month');
            }}
          />
        )}

        <DailyActivityDrawer
          open={!!timelineSalesman}
          onOpenChange={(open) => !open && setTimelineSalesman(null)}
          salesmanId={timelineSalesman?.id || null}
          date={timelineSalesman?.date || null}
        />

        <SalesmanMonthlyDrawer
          open={!!monthlySalesman}
          onOpenChange={(open) => !open && setMonthlySalesman(null)}
          salesmanId={monthlySalesman?.id || null}
          salesmanName={monthlySalesman?.name || null}
          startDate={startDateStr}
          endDate={endDateStr}
          onDayClick={(id, name, d) => setTimelineSalesman({ id, name, date: d })}
        />
      </div>
    </AppLayout>
  );
}

export default function AttendancePage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.WORKING_DAYS_VIEW} requiredPermission="attendance:view">
      <Suspense
        fallback={
          <div className="p-8">
            <Skeleton className="h-[400px] w-full" />
          </div>
        }
      >
        <AttendancePageContent />
      </Suspense>
    </RoleGuard>
  );
}
