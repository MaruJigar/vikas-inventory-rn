import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { distributorService } from '@/services/distributor.service';
import { distributorsKeys } from '@/lib/query-keys/distributors';
import { PaginatedResponse, QueryParams } from '@/types/api/common.types';
import { DistributorDto } from '@/types/api/distributor.types';

export function useDistributorsQuery(
  params: QueryParams,
  options?: Omit<UseQueryOptions<PaginatedResponse<DistributorDto>, Error>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: distributorsKeys.list(params),
    queryFn: () => distributorService.getDistributors(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
}
