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
import { ArrowDown, ArrowUp } from 'lucide-react';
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
  categoryId?: string;
  minMrp?: string;
  maxMrp?: string;
  startDate?: string;
  endDate?: string;
  ownProductsOnly?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onCategoryChange: (value: string | undefined) => void;
  onMinMrpChange: (value: string | undefined) => void;
  onMaxMrpChange: (value: string | undefined) => void;
  onStartDateChange: (value: string | undefined) => void;
  onEndDateChange: (value: string | undefined) => void;
  onOwnProductsOnlyChange?: (checked: boolean) => void;
  onSortChange: (sortBy: string, sortOrder: 'asc' | 'desc') => void;
}

export function ProductFilters({
  categoryId,
  sortBy = 'created_at',
  sortOrder = 'desc',
  onCategoryChange,
  onSortChange,
}: Pick<
  ProductFiltersProps,
  'categoryId' | 'sortBy' | 'sortOrder' | 'onCategoryChange' | 'onSortChange'
>) {
  const { data: categoriesResponse } = useGetCategories({ limit: 1000 });
  const categories = categoriesResponse?.data ?? [];

  const activeCategoryLabel =
    !categoryId
      ? 'All Categories'
      : categoryId === 'uncategorized'
        ? 'Uncategorized'
        : categories.find((c) => c.id === categoryId)?.name || 'Category';

  const activeSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label || 'Created At';

  return (
    <>
      <div className="w-full sm:w-44">
        <Select
          value={categoryId || 'ALL'}
          onValueChange={(val) =>
            onCategoryChange(val === 'ALL' || !val ? undefined : val)
          }
        >
          <SelectTrigger className="h-8 w-full text-xs">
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

      <div className="flex items-center gap-1.5">
        <Select
          value={sortBy}
          onValueChange={(val) => {
            if (val) onSortChange(val, sortOrder);
          }}
        >
          <SelectTrigger className="h-8 w-32 text-xs">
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
          className="h-8 px-2 text-xs"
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
    </>
  );
}

export function ProductMoreFilters({
  minMrp = '',
  maxMrp = '',
  startDate,
  endDate,
  ownProductsOnly = false,
  onMinMrpChange,
  onMaxMrpChange,
  onStartDateChange,
  onEndDateChange,
  onOwnProductsOnlyChange,
}: Pick<
  ProductFiltersProps,
  | 'minMrp'
  | 'maxMrp'
  | 'startDate'
  | 'endDate'
  | 'ownProductsOnly'
  | 'onMinMrpChange'
  | 'onMaxMrpChange'
  | 'onStartDateChange'
  | 'onEndDateChange'
  | 'onOwnProductsOnlyChange'
>) {
  const [localMinMrp, setLocalMinMrp] = useState(minMrp);
  const [localMaxMrp, setLocalMaxMrp] = useState(maxMrp);

  const debouncedMinMrp = useDebounce(localMinMrp, 350);
  const debouncedMaxMrp = useDebounce(localMaxMrp, 350);

  useEffect(() => {
    setLocalMinMrp(minMrp);
  }, [minMrp]);

  useEffect(() => {
    setLocalMaxMrp(maxMrp);
  }, [maxMrp]);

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

  return (
    <>
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">MRP:</span>
        <Input
          type="number"
          min="0"
          step="0.01"
          value={localMinMrp}
          onChange={(e) => setLocalMinMrp(e.target.value)}
          placeholder="Min ₹"
          className="h-8 w-24 text-xs"
        />
        <span className="text-muted-foreground">-</span>
        <Input
          type="number"
          min="0"
          step="0.01"
          value={localMaxMrp}
          onChange={(e) => setLocalMaxMrp(e.target.value)}
          placeholder="Max ₹"
          className="h-8 w-24 text-xs"
        />
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Created:</span>
        <Input
          type="date"
          aria-label="Created from date"
          className="h-8 w-auto text-xs"
          value={startDate || ''}
          onChange={(e) => onStartDateChange(e.target.value || undefined)}
        />
        <span className="text-muted-foreground text-xs">to</span>
        <Input
          type="date"
          aria-label="Created to date"
          className="h-8 w-auto text-xs"
          value={endDate || ''}
          onChange={(e) => onEndDateChange(e.target.value || undefined)}
        />
      </div>

      {onOwnProductsOnlyChange && (
        <div className="flex items-center gap-2 px-2.5 rounded-md border bg-background h-8">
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
    </>
  );
}
