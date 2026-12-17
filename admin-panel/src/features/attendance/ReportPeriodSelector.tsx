import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toKolkataDateString } from '@/lib/utils/date';
import { Input } from '@/components/ui/input';

export type ReportPeriod = 'day' | 'week' | 'month' | 'year' | 'custom';

interface Props {
  period: ReportPeriod;
  onPeriodChange: (p: ReportPeriod) => void;
  date: Date;
  onDateChange: (d: Date) => void;
  startDate?: Date;
  endDate?: Date;
  onDateRangeChange?: (start: Date, end: Date) => void;
}

export function ReportPeriodSelector({ period, onPeriodChange, date, onDateChange, startDate, endDate, onDateRangeChange }: Props) {
  
  const moveDate = (amount: number) => {
    const d = new Date(date);
    if (period === 'day') d.setDate(d.getDate() + amount);
    if (period === 'week') d.setDate(d.getDate() + (amount * 7));
    if (period === 'month') d.setMonth(d.getMonth() + amount);
    if (period === 'year') d.setFullYear(d.getFullYear() + amount);
    onDateChange(d);
  };

  const formatDisplay = () => {
    if (period === 'day') {
      return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(date);
    }
    if (period === 'month') {
      return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(date);
    }
    if (period === 'year') {
      return date.getFullYear().toString();
    }
    if (period === 'week') {
      // Find monday of the week
      const d = new Date(date);
      const day = d.getDay() || 7; 
      d.setDate(d.getDate() - day + 1);
      const endD = new Date(d);
      endD.setDate(d.getDate() + 6);
      const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
      return `${fmt.format(d)} - ${fmt.format(endD)}`;
    }
    return '';
  };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-card px-3 py-2.5 rounded-lg border">
      <div className="flex bg-muted p-1 rounded-md overflow-x-auto">
        {(['day', 'week', 'month', 'year', 'custom'] as ReportPeriod[]).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPeriodChange(p)}
            className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors capitalize ${
              period === p
                ? 'bg-background shadow-xs text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {period !== 'custom' ? (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon-sm" className="h-8 w-8" onClick={() => moveDate(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs font-semibold min-w-[140px] text-center text-foreground">{formatDisplay()}</span>
          <Button variant="outline" size="icon-sm" className="h-8 w-8" onClick={() => moveDate(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={startDate ? toKolkataDateString(startDate) : ''}
            onChange={(e) => {
              if (!e.target.value) return;
              const next = new Date(`${e.target.value}T00:00:00+05:30`);
              if (!isNaN(next.getTime())) onDateRangeChange?.(next, endDate || new Date());
            }}
            className="h-8 w-auto text-xs"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="date"
            value={endDate ? toKolkataDateString(endDate) : ''}
            onChange={(e) => {
              if (!e.target.value) return;
              const next = new Date(`${e.target.value}T00:00:00+05:30`);
              if (!isNaN(next.getTime())) onDateRangeChange?.(startDate || new Date(), next);
            }}
            className="h-8 w-auto text-xs"
          />
        </div>
      )}
    </div>
  );
}
