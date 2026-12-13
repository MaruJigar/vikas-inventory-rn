import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { manufacturerService } from '@/services/manufacturer.service';
import { manufacturersKeys } from '@/lib/query-keys/manufacturers';
import { PaginatedResponse } from '@/types/api/common.types';
import { ManufacturerDto } from '@/types/api/manufacturer.types';

export function useManufacturersQuery(
  filters: Record<string, unknown> = {},
  options?: Omit<UseQueryOptions<PaginatedResponse<ManufacturerDto>, Error>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: manufacturersKeys.list(filters),
    queryFn: () => manufacturerService.getManufacturers(filters),
    placeholderData: (previousData) => previousData,
    ...options,
  });
}
