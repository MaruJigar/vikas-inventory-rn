import { useQuery } from '@tanstack/react-query';
import { salesSummaryApi } from '@/features/analytics/sales/sales-summary/api';
import { inventoryValuationApi } from '@/features/analytics/inventory/inventory-valuation/api';
import { analyticsService } from '@/services/analytics.service';
import { ReportingPeriod } from '@/features/analytics/shared/components/ReportDateFilter';

export interface ReportDateQueryParams {
  period?: ReportingPeriod;
  startDate?: string;
  endDate?: string;
}

export function useSalesSummaryQuery(params: ReportDateQueryParams) {
  const cleanParams = {
    period: params.period,
    ...(params.startDate ? { startDate: params.startDate } : {}),
    ...(params.endDate ? { endDate: params.endDate } : {}),
  };
  return useQuery({
    queryKey: ['analytics', 'sales-summary', cleanParams],
    queryFn: async () => {
      const res = await salesSummaryApi.getSalesSummary(cleanParams);
      return res?.data || res;
    },
    staleTime: 2 * 60 * 1000,
    placeholderData: (previousData) => previousData,
  });
}

export function useInventoryValuationQuery() {
  return useQuery({
    queryKey: ['analytics', 'inventory-valuation'],
    queryFn: async () => {
      const res = await inventoryValuationApi.getInventoryValuation();
      return res?.data || [];
    },
    staleTime: 2 * 60 * 1000,
    placeholderData: (previousData) => previousData,
  });
}

export function useBackgroundJobsQuery(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['analytics', 'background-jobs', params || {}],
    queryFn: async () => {
      const res = await analyticsService.getJobPerformance(params);
      return res?.data || res;
    },
    staleTime: 60 * 1000,
    placeholderData: (previousData) => previousData,
  });
}

export function useDuplicateAuditQuery(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['analytics', 'shop-audits', 'duplicates'],
    queryFn: async () => {
      const res = await analyticsService.getDuplicateAudit();
      return res?.data || res;
    },
    enabled: options?.enabled ?? true,
    staleTime: 2 * 60 * 1000,
  });
}

export function useVerificationAuditQuery(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['analytics', 'shop-audits', 'verification'],
    queryFn: async () => {
      const res = await analyticsService.getVerificationAudit();
      return res?.data || res;
    },
    enabled: options?.enabled ?? true,
    staleTime: 2 * 60 * 1000,
  });
}

export function usePlatformGrowthQuery(params: ReportDateQueryParams) {
  const cleanParams = {
    period: params.period,
    ...(params.startDate ? { startDate: params.startDate } : {}),
    ...(params.endDate ? { endDate: params.endDate } : {}),
  };
  return useQuery({
    queryKey: ['analytics', 'platform-growth', cleanParams],
    queryFn: async () => {
      const res = await analyticsService.getPlatformGrowth(cleanParams);
      return res?.data || res;
    },
    staleTime: 2 * 60 * 1000,
    placeholderData: (previousData) => previousData,
  });
}
