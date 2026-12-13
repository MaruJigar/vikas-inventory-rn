import { MonthlySalesmanReport } from '@/types/api/attendance.types';
import { MonthCalendarView } from './MonthCalendarView';

interface Props {
  data?: MonthlySalesmanReport[];
  isLoading: boolean;
  onSalesmanClick: (salesmanId: string, salesmanName: string) => void;
  onCellClick: (salesmanId: string, salesmanName: string, date: string) => void;
}

export function WeekView({ data, isLoading, onCellClick, onSalesmanClick }: Props) {
  return (
    <MonthCalendarView
      data={data}
      isLoading={isLoading}
      onCellClick={onCellClick}
      onSalesmanClick={onSalesmanClick}
    />
  );
}
