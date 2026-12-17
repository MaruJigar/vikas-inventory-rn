import { MonthlySalesmanReport } from '@/types/api/attendance.types';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  data?: MonthlySalesmanReport[];
  isLoading: boolean;
  year: number;
  onMonthClick: (monthIndex: number) => void;
}

export function YearView({ data, isLoading, year, onMonthClick }: Props) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {[...Array(12)].map((_, i) => (
          <Skeleton key={i} className="h-48 w-full rounded-md" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-card rounded-lg border p-8 text-center text-muted-foreground">
        No attendance records for {year}.
      </div>
    );
  }

  // Aggregate stats per month using IST month formatting
  const monthStats = Array.from({ length: 12 }, (_, i) => ({
    monthIndex: i,
    monthName: new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      month: 'long',
    }).format(new Date(Date.UTC(year, i, 15))),
    present: 0,
    absent: 0,
    visits: 0,
  }));

  data.forEach(salesman => {
    salesman.days.forEach(day => {
      const dayDate = new Date(day.date);
      const mIdx = dayDate.getMonth();
      if (day.status === 'PRESENT') {
         monthStats[mIdx].present++;
         monthStats[mIdx].visits += day.visit_count;
      } else if (day.status === 'ABSENT' || day.status === 'HOLIDAY') {
         monthStats[mIdx].absent++;
      }
    });
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {monthStats.map((stat) => (
        <button
          key={stat.monthIndex}
          onClick={() => onMonthClick(stat.monthIndex)}
          className="bg-card rounded-lg border p-4 text-left hover:border-primary hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-primary group"
        >
          <h3 className="font-semibold text-base text-foreground mb-3 group-hover:text-primary">
            {stat.monthName}
          </h3>
          <div className="space-y-2 text-sm text-muted-foreground">
             <div className="flex justify-between items-center bg-emerald-500/10 px-2 py-1.5 rounded-sm">
                <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Present</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">{stat.present}</span>
             </div>
             <div className="flex justify-between items-center bg-red-500/10 px-2 py-1.5 rounded-sm">
                <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full border-2 border-red-500" /> Absent</span>
                <span className="font-semibold text-red-600 dark:text-red-400 tabular-nums">{stat.absent}</span>
             </div>
             <div className="flex justify-between items-center bg-muted/60 px-2 py-1.5 rounded-sm mt-2 border-t border-border">
                <span className="text-xs font-medium text-muted-foreground">Total Visits</span>
                <span className="font-semibold text-foreground tabular-nums">{stat.visits}</span>
             </div>
          </div>
        </button>
      ))}
    </div>
  );
}
