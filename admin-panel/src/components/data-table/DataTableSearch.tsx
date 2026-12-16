'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';

interface DataTableSearchProps {
  initialValue?: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  delay?: number;
  className?: string;
}

export function DataTableSearch({
  initialValue = '',
  onSearch,
  placeholder = 'Search...',
  delay = 350,
  className,
}: DataTableSearchProps) {
  const [value, setValue] = useState(initialValue);
  const debouncedValue = useDebounce(value, delay);

  // Sync internal state only when external URL value actually changes
  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  // Trigger search only when trimmed debounced value differs from external value
  useEffect(() => {
    const trimmedDebounced = debouncedValue.trim();
    const trimmedInitial = initialValue.trim();
    if (trimmedDebounced !== trimmedInitial) {
      onSearch(trimmedDebounced);
    }
  }, [debouncedValue, initialValue, onSearch]);

  return (
    <div className={cn('relative w-full sm:w-[260px] lg:w-[300px]', className)}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input
        type="text"
        placeholder={placeholder}
        className="pl-8 pr-8 h-8 text-xs bg-background"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label={placeholder}
      />
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => {
            setValue('');
            if (initialValue.trim() !== '') {
              onSearch('');
            }
          }}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}
