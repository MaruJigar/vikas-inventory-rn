'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface BarChartItem {
  label: string;
  value: number;
  formattedValue?: string;
  color?: string;
}

interface HorizontalBarChartCardProps {
  title: string;
  subtitle?: string;
  items: BarChartItem[];
  isLoading?: boolean;
  emptyText?: string;
  maxItems?: number;
  className?: string;
}

const DEFAULT_BAR_COLORS = [
  'bg-primary',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-indigo-500',
  'bg-cyan-500',
  'bg-rose-500',
];

export function HorizontalBarChartCard({
  title,
  subtitle,
  items,
  isLoading = false,
  emptyText = 'No chart data available.',
  maxItems = 6,
  className,
}: HorizontalBarChartCardProps) {
  const visible = items
    .filter((item) => item.value > 0)
    .slice(0, maxItems);
  const maxVal = Math.max(...visible.map((i) => i.value), 1);

  return (
    <Card className={cn('shadow-xs', className)}>
      <CardHeader className="pb-2 pt-3 px-4">
        <div className="flex items-baseline justify-between gap-2">
          <CardTitle className="text-sm font-semibold text-foreground">{title}</CardTitle>
          {subtitle && (
            <span className="text-[11px] text-muted-foreground">{subtitle}</span>
          )}
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        {isLoading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">{emptyText}</p>
        ) : (
          <div className="space-y-2.5">
            {visible.map((item, idx) => {
              const pct = Math.max(2, Math.round((item.value / maxVal) * 100));
              const barColor =
                item.color || DEFAULT_BAR_COLORS[idx % DEFAULT_BAR_COLORS.length];
              return (
                <div key={`${item.label}-${idx}`} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="truncate font-medium text-foreground">
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                      {item.formattedValue ?? item.value.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all', barColor)}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutSummaryCardProps {
  title: string;
  subtitle?: string;
  centerLabel: string;
  centerValue: string;
  segments: DonutSegment[];
  isLoading?: boolean;
  emptyText?: string;
  className?: string;
}

export function DonutSummaryCard({
  title,
  subtitle,
  centerLabel,
  centerValue,
  segments,
  isLoading = false,
  emptyText = 'No data available.',
  className,
}: DonutSummaryCardProps) {
  const positive = segments.filter((s) => s.value > 0);
  const total = positive.reduce((sum, s) => sum + s.value, 0);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <Card className={cn('shadow-xs', className)}>
      <CardHeader className="pb-2 pt-3 px-4">
        <div className="flex items-baseline justify-between gap-2">
          <CardTitle className="text-sm font-semibold text-foreground">{title}</CardTitle>
          {subtitle && (
            <span className="text-[11px] text-muted-foreground">{subtitle}</span>
          )}
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        {isLoading ? (
          <div className="flex items-center gap-4 py-2">
            <Skeleton className="h-28 w-28 rounded-full shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
          </div>
        ) : total === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">{emptyText}</p>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-muted"
                />
                {positive.map((seg, idx) => {
                  const dash = (seg.value / total) * circumference;
                  const offset = -accumulated;
                  accumulated += dash;
                  return (
                    <circle
                      key={`${seg.label}-${idx}`}
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="12"
                      strokeDasharray={`${dash} ${circumference - dash}`}
                      strokeDashoffset={offset}
                      strokeLinecap="butt"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-sm font-bold text-foreground tabular-nums leading-tight">
                  {centerValue}
                </span>
                <span className="text-[10px] text-muted-foreground leading-tight">
                  {centerLabel}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-1.5 min-w-0">
              {positive.map((seg, idx) => {
                const pct = Math.round((seg.value / total) * 100);
                return (
                  <div
                    key={`${seg.label}-${idx}`}
                    className="flex items-center justify-between text-xs gap-2"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="truncate text-foreground">{seg.label}</span>
                    </div>
                    <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                      {seg.value.toLocaleString('en-IN')} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
