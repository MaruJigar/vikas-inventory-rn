import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';

import { Card, DatePickerField } from '@/components';
import { colors, radius, spacing, typography } from '@/theme';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import {
  useCategories,
  type ProductQueryFilters,
  type ProductSortField,
} from '@/features/products/hooks';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function toIstDayStartIso(ymd: string): string | undefined {
  if (!DATE_RE.test(ymd)) return undefined;
  const parsed = new Date(`${ymd}T00:00:00.000+05:30`);
  return isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function toIstDayEndIso(ymd: string): string | undefined {
  if (!DATE_RE.test(ymd)) return undefined;
  const parsed = new Date(`${ymd}T23:59:59.999+05:30`);
  return isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function formatYmdInIst(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const todayYmd = formatYmdInIst(new Date());
  const last7dYmd = formatYmdInIst(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
  const last30dYmd = formatYmdInIst(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));

  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Shared sort & filter state hook for product add-to-cart screens.
 * Defaults to alphabetical API sorting (`name` ASC), removable via "Default".
 */
export function useProductSortFilterState(initialCategoryId?: string) {
  const [sortBy, setSortBy] = useState<ProductSortField | null>('name');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(
    initialCategoryId,
  );
  const [minMrpText, setMinMrpText] = useState('');
  const [maxMrpText, setMaxMrpText] = useState('');
  const [startDateText, setStartDateText] = useState('');
  const [endDateText, setEndDateText] = useState('');

  const debouncedMinMrp = useDebouncedValue(minMrpText.trim(), 350);
  const debouncedMaxMrp = useDebouncedValue(maxMrpText.trim(), 350);
  const debouncedStartDate = useDebouncedValue(startDateText.trim(), 350);
  const debouncedEndDate = useDebouncedValue(endDateText.trim(), 350);

  const minMrp = useMemo(() => {
    if (!debouncedMinMrp) return undefined;
    const n = Number(debouncedMinMrp);
    return !isNaN(n) && n >= 0 ? n : undefined;
  }, [debouncedMinMrp]);

  const maxMrp = useMemo(() => {
    if (!debouncedMaxMrp) return undefined;
    const n = Number(debouncedMaxMrp);
    return !isNaN(n) && n >= 0 ? n : undefined;
  }, [debouncedMaxMrp]);

  const startDateIso = useMemo(
    () => toIstDayStartIso(debouncedStartDate),
    [debouncedStartDate],
  );
  const endDateIso = useMemo(
    () => toIstDayEndIso(debouncedEndDate),
    [debouncedEndDate],
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedCategoryId) count += 1;
    if (minMrp !== undefined || maxMrp !== undefined) count += 1;
    if (startDateIso || endDateIso) count += 1;
    return count;
  }, [selectedCategoryId, minMrp, maxMrp, startDateIso, endDateIso]);

  const queryFilters = useMemo<Omit<ProductQueryFilters, 'search' | 'ownOnly'>>(
    () => ({
      sortBy,
      sortOrder,
      category_id: selectedCategoryId,
      minMrp,
      maxMrp,
      startDate: startDateIso,
      endDate: endDateIso,
    }),
    [sortBy, sortOrder, selectedCategoryId, minMrp, maxMrp, startDateIso, endDateIso],
  );

  const resetSortFilters = () => {
    setSelectedCategoryId(undefined);
    setMinMrpText('');
    setMaxMrpText('');
    setStartDateText('');
    setEndDateText('');
    setSortBy('name');
    setSortOrder('ASC');
  };

  return {
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    filtersOpen,
    setFiltersOpen,
    selectedCategoryId,
    setSelectedCategoryId,
    minMrpText,
    setMinMrpText,
    maxMrpText,
    setMaxMrpText,
    startDateText,
    setStartDateText,
    endDateText,
    setEndDateText,
    activeFilterCount,
    queryFilters,
    resetSortFilters,
  };
}

export function ProductSortFilterBar({
  state,
  onResetAll,
}: {
  state: ReturnType<typeof useProductSortFilterState>;
  onResetAll?: () => void;
}) {
  const { t } = useTranslation();
  const { data: categories } = useCategories();

  const sortFields: Array<{ key: ProductSortField; label: string }> = [
    { key: 'name', label: t('products.sortName') },
    { key: 'category', label: t('products.sortCategory') },
    { key: 'mrp', label: t('products.sortMrp') },
    { key: 'created_at', label: t('products.sortCreatedAt') },
  ];

  const handleSortPress = (field: ProductSortField) => {
    if (state.sortBy === field) {
      state.setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      state.setSortBy(field);
      state.setSortOrder(field === 'mrp' || field === 'created_at' ? 'DESC' : 'ASC');
    }
  };

  const applyDatePreset = (days: number | null) => {
    if (days === null) {
      state.setStartDateText('');
      state.setEndDateText('');
      return;
    }
    const now = new Date();
    const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    state.setStartDateText(formatYmdInIst(from));
    state.setEndDateText(formatYmdInIst(now));
  };

  const todayYmd = formatYmdInIst(new Date());
  const last7dYmd = formatYmdInIst(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
  const last30dYmd = formatYmdInIst(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));

  return (
    <>
      <View style={styles.toolbar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <Chip
            label={t('products.sortNone')}
            active={state.sortBy === null}
            onPress={() => state.setSortBy(null)}
          />
          {sortFields.map(({ key, label }) => {
            const active = state.sortBy === key;
            const arrow = active ? (state.sortOrder === 'ASC' ? ' ↑' : ' ↓') : '';
            const todayYmd = formatYmdInIst(new Date());
  const last7dYmd = formatYmdInIst(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
  const last30dYmd = formatYmdInIst(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));

  return (
              <Chip
                key={key}
                label={`${label}${arrow}`}
                active={active}
                onPress={() => handleSortPress(key)}
              />
            );
          })}
        </ScrollView>

        <Pressable
          onPress={() => state.setFiltersOpen((v) => !v)}
          style={[
            styles.filterToggle,
            (state.filtersOpen || state.activeFilterCount > 0) &&
              styles.filterToggleActive,
          ]}
          accessibilityRole="button"
        >
          <Ionicons
            name="options-outline"
            size={16}
            color={
              state.filtersOpen || state.activeFilterCount > 0
                ? '#FFFFFF'
                : colors.text
            }
          />
          <Text
            style={[
              styles.filterToggleText,
              (state.filtersOpen || state.activeFilterCount > 0) &&
                styles.filterToggleTextActive,
            ]}
          >
            {state.activeFilterCount > 0
              ? `${t('products.filters')} (${state.activeFilterCount})`
              : t('products.filters')}
          </Text>
        </Pressable>
      </View>

      {state.filtersOpen ? (
        <Card style={styles.filterPanel}>
          <Text style={styles.filterHeading}>{t('products.categoryLabel')}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            <Chip
              label={t('products.allCategories')}
              active={!state.selectedCategoryId}
              onPress={() => state.setSelectedCategoryId(undefined)}
            />
            <Chip
              label={t('products.uncategorized')}
              active={state.selectedCategoryId === 'uncategorized'}
              onPress={() => state.setSelectedCategoryId('uncategorized')}
            />
            {(categories ?? []).map((cat) => (
              <Chip
                key={cat.id}
                label={cat.name}
                active={state.selectedCategoryId === cat.id}
                onPress={() => state.setSelectedCategoryId(cat.id)}
              />
            ))}
          </ScrollView>

          <Text style={styles.filterHeading}>{t('products.mrpRange')}</Text>
          <View style={styles.rowInputs}>
            <TextInput
              style={styles.miniInput}
              value={state.minMrpText}
              onChangeText={state.setMinMrpText}
              placeholder={t('products.minMrp')}
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
            />
            <Text style={styles.dash}>–</Text>
            <TextInput
              style={styles.miniInput}
              value={state.maxMrpText}
              onChangeText={state.setMaxMrpText}
              placeholder={t('products.maxMrp')}
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
            />
          </View>

          <Text style={styles.filterHeading}>{t('products.createdRange')}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            <Chip
              label={t('products.dateAll')}
              active={!state.startDateText && !state.endDateText}
              onPress={() => applyDatePreset(null)}
            />
            <Chip
              label={t('products.dateToday')}
              active={
                state.startDateText === todayYmd && state.endDateText === todayYmd
              }
              onPress={() => applyDatePreset(0)}
            />
            <Chip
              label={t('products.date7d')}
              active={
                state.startDateText === last7dYmd && state.endDateText === todayYmd
              }
              onPress={() => applyDatePreset(7)}
            />
            <Chip
              label={t('products.date30d')}
              active={
                state.startDateText === last30dYmd && state.endDateText === todayYmd
              }
              onPress={() => applyDatePreset(30)}
            />
          </ScrollView>

          <View style={styles.rowInputs}>
            <DatePickerField
              value={state.startDateText}
              onChange={state.setStartDateText}
              placeholder={t('products.fromDate')}
            />
            <Text style={styles.dash}>–</Text>
            <DatePickerField
              value={state.endDateText}
              onChange={state.setEndDateText}
              placeholder={t('products.toDate')}
            />
          </View>

          <View style={styles.filterFooter}>
            <Pressable
              onPress={() => {
                state.resetSortFilters();
                onResetAll?.();
              }}
              style={styles.resetBtn}
            >
              <Text style={styles.resetText}>{t('products.clearAll')}</Text>
            </Pressable>
          </View>
        </Card>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  chips: { gap: spacing.xs, paddingVertical: 2 },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.text },
  chipTextActive: { color: '#FFFFFF' },
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterToggleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterToggleText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
  filterToggleTextActive: { color: '#FFFFFF' },
  filterPanel: {
    marginBottom: spacing.sm,
    padding: spacing.md,
    gap: spacing.xs,
  },
  filterHeading: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  rowInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  miniInput: {
    flex: 1,
    height: 38,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 13,
  },
  dash: { color: colors.textMuted },
  filterFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.xs,
  },
  resetBtn: { paddingVertical: 4, paddingHorizontal: spacing.sm },
  resetText: { ...typography.caption, fontWeight: '600', color: colors.primary },
});
