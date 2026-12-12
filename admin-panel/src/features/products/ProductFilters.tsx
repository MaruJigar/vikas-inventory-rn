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
import { useGetCategories } from '@/hooks/categories/useCategories';
import { ArrowDown, ArrowUp, RotateCcw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';

const SORT_OPTIONS = [
  { value: 'created_at', label: 'Created At' },
  { value: 'name', label: 'Name' },
  { value: 'category', label: 'Category' },
  { value: 'mrp', label: 'MRP' },
] as const;

interface ProductFiltersProps {
  searchQuery: string;
  categoryId?: string;
  minMrp?: string;
  maxMrp?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string | undefined) => void;
  onMinMrpChange: (value: string | undefined) => void;
  onMaxMrpChange: (value: string | undefined) => void;
  onStartDateChange: (value: string | undefined) => void;
  onEndDateChange: (value: string | undefined) => void;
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
  sortBy = 'created_at',
  sortOrder = 'desc',
  onSearchChange,
  onCategoryChange,
  onMinMrpChange,
  onMaxMrpChange,
  onStartDateChange,
  onEndDateChange,
  onSortChange,
  onClearFilters,
}: ProductFiltersProps) {
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [localMinMrp, setLocalMinMrp] = useState(minMrp);
  const [localMaxMrp, setLocalMaxMrp] = useState(maxMrp);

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
    const timer = setTimeout(() => {
      if (localSearch !== searchQuery) {
        onSearchChange(localSearch);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, onSearchChange, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localMinMrp !== minMrp) {
        onMinMrpChange(localMinMrp.trim() || undefined);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localMinMrp, minMrp, onMinMrpChange]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localMaxMrp !== maxMrp) {
        onMaxMrpChange(localMaxMrp.trim() || undefined);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localMaxMrp, maxMrp, onMaxMrpChange]);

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
      sortBy !== 'created_at' ||
      sortOrder !== 'desc',
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Search by Name / SKU / HSN */}
      <div className="relative w-64 flex-shrink-0">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <Input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Search by name, SKU, HSN..."
          className="pl-10 h-9"
        />
      </div>

      {/* Category Filter */}
      <div className="w-48">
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
        <span className="text-sm text-muted-foreground">MRP:</span>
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
        <span className="text-sm text-muted-foreground">Created:</span>
        <Input
          type="date"
          aria-label="Created from date"
          className="h-9 w-auto"
          value={startDate || ''}
          onChange={(e) => onStartDateChange(e.target.value || undefined)}
        />
        <span className="text-muted-foreground">to</span>
        <Input
          type="date"
          aria-label="Created to date"
          className="h-9 w-auto"
          value={endDate || ''}
          onChange={(e) => onEndDateChange(e.target.value || undefined)}
        />
      </div>

      {/* Sort By + Order */}
      <div className="flex items-center gap-1.5">
        <span className="text-sm text-muted-foreground">Sort:</span>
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
          Reset
        </Button>
      )}
    </div>
  );
}
