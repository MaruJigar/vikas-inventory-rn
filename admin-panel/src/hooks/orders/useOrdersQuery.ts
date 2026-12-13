import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { orderService } from '@/services/order.service';
import { ordersKeys } from '@/lib/query-keys/orders';
import { PaginatedResponse, QueryParams } from '@/types/api/common.types';
import { OrderDto } from '@/types/api/order.types';

export function useOrdersQuery(
  params?: QueryParams,
  options?: Omit<UseQueryOptions<PaginatedResponse<OrderDto>, Error>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: ordersKeys.list(params || {}),
    queryFn: () => orderService.getOrders(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
}
