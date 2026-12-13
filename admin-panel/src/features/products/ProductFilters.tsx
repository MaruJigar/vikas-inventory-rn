'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useGetCategories } from '@/hooks/categories/useCategories';
import { ArrowDown, ArrowUp, RotateCcw, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDebounce } from '@/hooks/useDebounce';

const SORT_OPTIONS = [
  { value: 'created_at', label: 'Created At' },
  { value: 'name', label: 'Name' },
  { value: 'category', label: 'Category' },
  { value: 'mrp', label: 'MRP' },
  { value: 'hsn_code', label: 'HSN Code' },
] as const;

interface ProductFiltersProps {
  searchQuery: string;
  categoryId?: string;
  minMrp?: string;
  maxMrp?: string;
  startDate?: string;
  endDate?: string;
  ownProductsOnly?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string | undefined) => void;
  onMinMrpChange: (value: string | undefined) => void;
  onMaxMrpChange: (value: string | undefined) => void;
  onStartDateChange: (value: string | undefined) => void;
  onEndDateChange: (value: string | undefined) => void;
  onOwnProductsOnlyChange?: (checked: boolean) => void;
  onSortChange: (sortBy: string, sortOrder: 'asc' | 'desc') => void;
  onClearFilters: () => void;
}

export function ProductFilters({
  searchQuery,
  categoryId,
  minMrp = '',
  maxMrp = '',
  startDate,
  endDate,
  ownProductsOnly = false,
  sortBy = 'created_at',
  sortOrder = 'desc',
  onSearchChange,
  onCategoryChange,
  onMinMrpChange,
  onMaxMrpChange,
  onStartDateChange,
  onEndDateChange,
  onOwnProductsOnlyChange,
  onSortChange,
  onClearFilters,
}: ProductFiltersProps) {
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [localMinMrp, setLocalMinMrp] = useState(minMrp);
  const [localMaxMrp, setLocalMaxMrp] = useState(maxMrp);

  const debouncedSearch = useDebounce(localSearch, 350);
  const debouncedMinMrp = useDebounce(localMinMrp, 350);
  const debouncedMaxMrp = useDebounce(localMaxMrp, 350);

  const { data: categoriesResponse } = useGetCategories({ limit: 1000 });
  const categories = categoriesResponse?.data ?? [];

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    setLocalMinMrp(minMrp);
  }, [minMrp]);

  useEffect(() => {
    setLocalMaxMrp(maxMrp);
  }, [maxMrp]);

  useEffect(() => {
    if (debouncedSearch.trim() !== searchQuery.trim()) {
      onSearchChange(debouncedSearch.trim());
    }
  }, [debouncedSearch, onSearchChange, searchQuery]);

  useEffect(() => {
    const nextVal = debouncedMinMrp.trim() || undefined;
    const currVal = minMrp.trim() || undefined;
    if (nextVal !== currVal) {
      onMinMrpChange(nextVal);
    }
  }, [debouncedMinMrp, minMrp, onMinMrpChange]);

  useEffect(() => {
    const nextVal = debouncedMaxMrp.trim() || undefined;
    const currVal = maxMrp.trim() || undefined;
    if (nextVal !== currVal) {
      onMaxMrpChange(nextVal);
    }
  }, [debouncedMaxMrp, maxMrp, onMaxMrpChange]);

  const activeCategoryLabel =
    !categoryId
      ? 'All Categories'
      : categoryId === 'uncategorized'
        ? 'Uncategorized'
        : categories.find((c) => c.id === categoryId)?.name || 'Category';

  const activeSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label || 'Created At';

  const hasActiveFilters = Boolean(
    searchQuery ||
      categoryId ||
      minMrp ||
      maxMrp ||
      startDate ||
      endDate ||
      ownProductsOnly ||
      sortBy !== 'created_at' ||
      sortOrder !== 'desc'
  );

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3 sm:p-4 shadow-xs">
      {/* Search by Name / SKU / HSN */}
      <div className="relative w-full sm:w-64 flex-shrink-0">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Search name, SKU, HSN..."
          className="pl-8 pr-8 h-9"
        />
        {localSearch && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => {
              setLocalSearch('');
              if (searchQuery) onSearchChange('');
            }}
            className="absolute right-1.5 top-1/2 -translate-y-1/2"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* Category Filter */}
      <div className="w-full sm:w-48">
        <Select
          value={categoryId || 'ALL'}
          onValueChange={(val) =>
            onCategoryChange(val === 'ALL' || !val ? undefined : val)
          }
        >
          <SelectTrigger className="h-9 w-full">
            <SelectValue placeholder="All Categories">
              {activeCategoryLabel}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Categories</SelectItem>
            <SelectItem value="uncategorized">Uncategorized</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* MRP Range Filter */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">MRP:</span>
        <Input
          type="number"
          min="0"
          step="0.01"
          value={localMinMrp}
          onChange={(e) => setLocalMinMrp(e.target.value)}
          placeholder="Min ₹"
          className="h-9 w-24"
        />
        <span className="text-muted-foreground">-</span>
        <Input
          type="number"
          min="0"
          step="0.01"
          value={localMaxMrp}
          onChange={(e) => setLocalMaxMrp(e.target.value)}
          placeholder="Max ₹"
          className="h-9 w-24"
        />
      </div>

      {/* Created At Date Range Filter */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Created:</span>
        <Input
          type="date"
          aria-label="Created from date"
          className="h-9 w-auto"
          value={startDate || ''}
          onChange={(e) => onStartDateChange(e.target.value || undefined)}
        />
        <span className="text-muted-foreground text-xs">to</span>
        <Input
          type="date"
          aria-label="Created to date"
          className="h-9 w-auto"
          value={endDate || ''}
          onChange={(e) => onEndDateChange(e.target.value || undefined)}
        />
      </div>

      {onOwnProductsOnlyChange && (
        <div className="flex items-center gap-2 px-2 py-1 rounded-md border bg-background h-9">
          <Checkbox
            id="own-products-filter"
            checked={ownProductsOnly}
            onCheckedChange={(checked) => onOwnProductsOnlyChange(Boolean(checked))}
          />
          <Label htmlFor="own-products-filter" className="text-xs font-medium cursor-pointer">
            My products only
          </Label>
        </div>
      )}

      {/* Sort By + Order */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Sort:</span>
        <Select
          value={sortBy}
          onValueChange={(val) => {
            if (val) onSortChange(val, sortOrder);
          }}
        >
          <SelectTrigger className="h-9 w-36">
            <SelectValue placeholder="Sort by">{activeSortLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 px-2.5"
          onClick={() =>
            onSortChange(sortBy, sortOrder === 'asc' ? 'desc' : 'asc')
          }
          title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
        >
          {sortOrder === 'asc' ? (
            <>
              <ArrowUp className="h-3.5 w-3.5 mr-1" />
              Asc
            </>
          ) : (
            <>
              <ArrowDown className="h-3.5 w-3.5 mr-1" />
              Desc
            </>
          )}
        </Button>
      </div>

      {hasActiveFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9"
          onClick={onClearFilters}
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1" />
          Clear filters
        </Button>
      )}
    </div>
  );
}
