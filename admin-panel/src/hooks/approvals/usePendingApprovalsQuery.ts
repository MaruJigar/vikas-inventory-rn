import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { approvalService } from '@/services/approval.service';
import { approvalsKeys } from '@/lib/query-keys/approvals';
import { PaginatedResponse } from '@/types/api/common.types';
import { ApprovalRequestDto } from '@/types/approval.types';

export function usePendingApprovalsQuery(
  options?: Omit<UseQueryOptions<PaginatedResponse<ApprovalRequestDto>, Error>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: approvalsKeys.list({ limit: 100, status: 'PENDING_APPROVAL' }),
    queryFn: () => approvalService.getApprovals({ limit: 100, status: 'PENDING_APPROVAL' }),
    ...options,
  });
}
