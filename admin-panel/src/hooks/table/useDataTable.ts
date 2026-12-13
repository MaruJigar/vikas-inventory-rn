'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useRef, useTransition } from 'react';
import { parseTableQueryParams } from '@/lib/table/table-query-parser';
import { buildTableQueryString } from '@/lib/table/table-query-builder';
import { QueryParams } from '@/types/api/common.types';

export function useDataTable() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const searchParamsRef = useRef(searchParams);
  searchParamsRef.current = searchParams;

  // The current query state is derived directly from the URL.
  const queryState = useMemo(() => parseTableQueryParams(searchParams), [searchParams]);

  const updateUrl = useCallback(
    (updates: Partial<QueryParams>) => {
      const current = searchParamsRef.current;
      const queryString = buildTableQueryString(current, updates);
      if (queryString === current.toString()) {
        return;
      }
      startTransition(() => {
        router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
      });
    },
    [pathname, router]
  );

  const setPage = useCallback(
    (page: number) => {
      updateUrl({ page: page <= 1 ? undefined : page });
    },
    [updateUrl]
  );

  const setLimit = useCallback(
    (limit: number) => {
      updateUrl({ limit, page: undefined });
    },
    [updateUrl]
  );

  const setSearch = useCallback(
    (search: string) => {
      const trimmed = search.trim();
      updateUrl({ search: trimmed || undefined, page: undefined });
    },
    [updateUrl]
  );

  const setSort = useCallback(
    (sortBy: string, sortOrder: 'asc' | 'desc') => {
      updateUrl({ sortBy, sortOrder, page: undefined });
    },
    [updateUrl]
  );

  const clearSort = useCallback(() => {
    updateUrl({ sortBy: undefined, sortOrder: undefined, page: undefined });
  }, [updateUrl]);

  /**
   * Cycles sorting cleanly across ascending -> descending -> unsorted default,
   * or toggles based on current state.
   */
  const toggleSort = useCallback(
    (field: string, initialOrder: 'asc' | 'desc' = 'asc') => {
      const current = parseTableQueryParams(searchParamsRef.current);
      if (current.sortBy !== field) {
        updateUrl({ sortBy: field, sortOrder: initialOrder, page: undefined });
      } else if (current.sortOrder === initialOrder) {
        updateUrl({
          sortBy: field,
          sortOrder: initialOrder === 'asc' ? 'desc' : 'asc',
          page: undefined,
        });
      } else {
        updateUrl({ sortBy: undefined, sortOrder: undefined, page: undefined });
      }
    },
    [updateUrl]
  );

  const setFilter = useCallback(
    (key: string, value: string | undefined) => {
      updateUrl({ [key]: value || undefined, page: undefined });
    },
    [updateUrl]
  );

  const resetFilters = useCallback(
    (preserveKeys: string[] = ['limit']) => {
      const current = searchParamsRef.current;
      const updates: Partial<QueryParams> = {};
      current.forEach((_, key) => {
        if (!preserveKeys.includes(key)) {
          updates[key] = undefined;
        }
      });
      updateUrl(updates);
    },
    [updateUrl]
  );

  return {
    queryState,
    isPending,
    setPage,
    setLimit,
    setSearch,
    setSort,
    clearSort,
    toggleSort,
    setFilter,
    resetFilters,
    updateUrl,
  };
}
