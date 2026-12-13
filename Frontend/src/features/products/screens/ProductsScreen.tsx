import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Screen, Input, EmptyState, Spinner, Card } from '@/components';
import { colors, radius, spacing, typography } from '@/theme';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { usePullToRefresh } from '@/lib/usePullToRefresh';
import { getApiErrorMessage } from '@/lib/apiError';
import { confirmAction, notify } from '@/lib/dialog';
import { useAuthStore } from '@/store/useAuthStore';
import { useVisitStore } from '@/store/useVisitStore';
import {
  useProducts,
  useDeleteProduct,
  useCategories,
  type ProductSortField,
} from '@/features/products/hooks';
import { ProductCard } from '@/features/products/components/ProductCard';
import { useCartStore } from '@/store/useCartStore';
import { computeCartTotals, formatINR } from '@/features/products/pricing';
import type { Product } from '@/types/product';
import type { HomeScreenProps } from '@/navigation/types';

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

export function ProductsScreen({
  navigation,
  route,
}: HomeScreenProps<'Products'>) {
  const { t } = useTranslation();
  const isDistributor = useAuthStore((s) => s.user?.role) === 'DISTRIBUTOR_ADMIN';
  const activeVisit = useVisitStore((s) => s.activeVisit);
  const canAdd = !!activeVisit; // add-to-cart only during an active shop visit

  const [query, setQuery] = useState('');
  const search = useDebouncedValue(query.trim(), 350);

  // Default to alphabetical API sorting when browsing/adding products to cart;
  // user can switch sort fields/direction or remove sort via the "Default" chip.
  const [sortBy, setSortBy] = useState<ProductSortField | null>('name');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC');

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(
    route.params?.categoryId,
  );
  const [minMrpText, setMinMrpText] = useState('');
  const [maxMrpText, setMaxMrpText] = useState('');
  const [startDateText, setStartDateText] = useState('');
  const [endDateText, setEndDateText] = useState('');

  const debouncedMinMrp = useDebouncedValue(minMrpText.trim(), 350);
  const debouncedMaxMrp = useDebouncedValue(maxMrpText.trim(), 350);
  const debouncedStartDate = useDebouncedValue(startDateText.trim(), 350);
  const debouncedEndDate = useDebouncedValue(endDateText.trim(), 350);

  const routeCategoryId = route.params?.categoryId;
  const routeCategoryName = route.params?.categoryName;

  React.useEffect(() => {
    setSelectedCategoryId(routeCategoryId);
  }, [routeCategoryId]);

  React.useEffect(() => {
    if (routeCategoryName) navigation.setOptions({ title: routeCategoryName });
  }, [routeCategoryName, navigation]);

  const { data: categories } = useCategories();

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

  const queryFilters = useMemo(
    () => ({
      search: search || undefined,
      sortBy,
      sortOrder,
      category_id: selectedCategoryId,
      minMrp,
      maxMrp,
      startDate: startDateIso,
      endDate: endDateIso,
    }),
    [
      search,
      sortBy,
      sortOrder,
      selectedCategoryId,
      minMrp,
      maxMrp,
      startDateIso,
      endDateIso,
    ],
  );

  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useProducts(queryFilters);
  const { refreshing, onRefresh } = usePullToRefresh(refetch);

  const products = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data],
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedCategoryId) count += 1;
    if (minMrp !== undefined || maxMrp !== undefined) count += 1;
    if (startDateIso || endDateIso) count += 1;
    return count;
  }, [selectedCategoryId, minMrp, maxMrp, startDateIso, endDateIso]);

  const handleSortPress = (field: ProductSortField) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortBy(field);
      setSortOrder(field === 'mrp' || field === 'created_at' ? 'DESC' : 'ASC');
    }
  };

  const applyDatePreset = (days: number | null) => {
    if (days === null) {
      setStartDateText('');
      setEndDateText('');
      return;
    }
    const now = new Date();
    const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    setStartDateText(formatYmdInIst(from));
    setEndDateText(formatYmdInIst(now));
  };

  const resetAll = () => {
    setQuery('');
    setSelectedCategoryId(undefined);
    setMinMrpText('');
    setMaxMrpText('');
    setStartDateText('');
    setEndDateText('');
    setSortBy('name');
    setSortOrder('ASC');
  };

  const deleteProduct = useDeleteProduct();

  const items = useCartStore((s) => s.items);
  const totals = useMemo(
    () => computeCartTotals(Object.values(items)),
    [items],
  );

  const renderItem = ({ item }: { item: Product }) => {
    const ownProduct =
      isDistributor && item.product_source === 'DISTRIBUTOR_CREATED';
    return (
      <ProductCard
        product={item}
        addable={canAdd}
        enforceStock={isDistributor}
        onEdit={
          ownProduct
            ? () => navigation.navigate('AddProduct', { product: item })
            : undefined
        }
        onDelete={
          ownProduct
            ? () =>
                confirmAction({
                  title: t('products.deleteConfirm'),
                  confirmLabel: t('products.delete'),
                  cancelLabel: t('common.cancel'),
                  destructive: true,
                  onConfirm: () =>
                    deleteProduct.mutate(item.id, {
                      onError: (e) =>
                        notify(
                          getApiErrorMessage(e, t) ||
                            t('products.deleteError'),
                        ),
                    }),
                })
            : undefined
        }
      />
    );
  };

  const sortFields: Array<{ key: ProductSortField; label: string }> = [
    { key: 'name', label: t('products.sortName') },
    { key: 'category', label: t('products.sortCategory') },
    { key: 'mrp', label: t('products.sortMrp') },
    { key: 'created_at', label: t('products.sortCreatedAt') },
  ];

  return (
    <Screen scroll={false} edges={[]}>
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder={t('products.searchPlaceholder')}
        autoCapitalize="none"
        returnKeyType="search"
      />

      {/* Sort & Filter Bar */}
      <View style={styles.toolbar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <Chip
            label={t('products.sortNone')}
            active={sortBy === null}
            onPress={() => setSortBy(null)}
          />
          {sortFields.map(({ key, label }) => {
            const active = sortBy === key;
            const arrow = active ? (sortOrder === 'ASC' ? ' ↑' : ' ↓') : '';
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
          onPress={() => setFiltersOpen((v) => !v)}
          style={[
            styles.filterToggle,
            (filtersOpen || activeFilterCount > 0) && styles.filterToggleActive,
          ]}
          accessibilityRole="button"
        >
          <Ionicons
            name="options-outline"
            size={16}
            color={
              filtersOpen || activeFilterCount > 0 ? '#FFFFFF' : colors.text
            }
          />
          <Text
            style={[
              styles.filterToggleText,
              (filtersOpen || activeFilterCount > 0) &&
                styles.filterToggleTextActive,
            ]}
          >
            {activeFilterCount > 0
              ? `${t('products.filters')} (${activeFilterCount})`
              : t('products.filters')}
          </Text>
        </Pressable>
      </View>

      {filtersOpen ? (
        <Card style={styles.filterPanel}>
          {/* Category Filter */}
          <Text style={styles.filterHeading}>{t('products.categoryLabel')}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            <Chip
              label={t('products.allCategories')}
              active={!selectedCategoryId}
              onPress={() => setSelectedCategoryId(undefined)}
            />
            <Chip
              label={t('products.uncategorized')}
              active={selectedCategoryId === 'uncategorized'}
              onPress={() => setSelectedCategoryId('uncategorized')}
            />
            {(categories ?? []).map((cat) => (
              <Chip
                key={cat.id}
                label={cat.name}
                active={selectedCategoryId === cat.id}
                onPress={() => setSelectedCategoryId(cat.id)}
              />
            ))}
          </ScrollView>

          {/* MRP Range */}
          <Text style={styles.filterHeading}>{t('products.mrpRange')}</Text>
          <View style={styles.rowInputs}>
            <TextInput
              style={styles.miniInput}
              value={minMrpText}
              onChangeText={setMinMrpText}
              placeholder={t('products.minMrp')}
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
            />
            <Text style={styles.dash}>–</Text>
            <TextInput
              style={styles.miniInput}
              value={maxMrpText}
              onChangeText={setMaxMrpText}
              placeholder={t('products.maxMrp')}
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
            />
          </View>

          {/* Created Date Range */}
          <Text style={styles.filterHeading}>{t('products.createdRange')}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            <Chip
              label={t('products.dateAll')}
              active={!startDateText && !endDateText}
              onPress={() => applyDatePreset(null)}
            />
            <Chip
              label={t('products.dateToday')}
              active={
                !!startDateText &&
                startDateText === formatYmdInIst(new Date()) &&
                endDateText === formatYmdInIst(new Date())
              }
              onPress={() => applyDatePreset(0)}
            />
            <Chip
              label={t('products.date7d')}
              active={false}
              onPress={() => applyDatePreset(7)}
            />
            <Chip
              label={t('products.date30d')}
              active={false}
              onPress={() => applyDatePreset(30)}
            />
          </ScrollView>

          <View style={styles.rowInputs}>
            <TextInput
              style={styles.miniInput}
              value={startDateText}
              onChangeText={setStartDateText}
              placeholder={t('products.fromDate')}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
            />
            <Text style={styles.dash}>–</Text>
            <TextInput
              style={styles.miniInput}
              value={endDateText}
              onChangeText={setEndDateText}
              placeholder={t('products.toDate')}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
            />
          </View>

          <View style={styles.filterFooter}>
            <Pressable onPress={resetAll} style={styles.resetBtn}>
              <Text style={styles.resetText}>{t('products.clearAll')}</Text>
            </Pressable>
          </View>
        </Card>
      ) : null}

      {!canAdd ? (
        <View style={styles.hint}>
          <Ionicons
            name="information-circle-outline"
            size={16}
            color={colors.textMuted}
          />
          <Text style={styles.hintText}>{t('products.visitToAdd')}</Text>
        </View>
      ) : null}

      {isLoading ? (
        <Spinner />
      ) : isError ? (
        <EmptyState
          title={t('products.loadError')}
          actionLabel={t('common.retry')}
          onAction={() => void refetch()}
        />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onRefresh={() => void onRefresh()}
          refreshing={refreshing}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
          }}
          ListEmptyComponent={
            isFetchingNextPage ? (
              <ActivityIndicator style={styles.footer} color={colors.primary} />
            ) : (
              <EmptyState
                title={
                  search || activeFilterCount > 0
                    ? t('products.noResults')
                    : t('products.empty')
                }
              />
            )
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator style={styles.footer} color={colors.primary} />
            ) : null
          }
        />
      )}

      {totals.itemCount > 0 ? (
        <Pressable
          style={styles.cartBar}
          onPress={() => navigation.navigate('Cart')}
          accessibilityRole="button"
        >
          <Text style={styles.cartBarText}>
            {t('products.cartItems', { count: totals.itemCount })}
          </Text>
          <View style={styles.cartBarRight}>
            <Text style={styles.cartBarTotal}>
              {formatINR(totals.finalPayable)}
            </Text>
            <Text style={styles.cartBarCta}>{t('products.viewCart')}</Text>
          </View>
        </Pressable>
      ) : null}

      {isDistributor ? (
        <Pressable
          style={[styles.fab, totals.itemCount > 0 && styles.fabRaised]}
          onPress={() => navigation.navigate('AddProduct')}
          accessibilityRole="button"
          accessibilityLabel={t('products.form.title')}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </Screen>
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
  filterToggleText: { ...typography.caption, fontWeight: '600', color: colors.text },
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
  listContent: { paddingBottom: spacing.xxl * 2.5, flexGrow: 1 },
  footer: { paddingVertical: spacing.lg },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  hintText: { ...typography.caption, color: colors.textMuted, flex: 1 },
  cartBar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  cartBarText: { ...typography.title, color: '#FFFFFF' },
  cartBarRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cartBarTotal: { ...typography.title, color: '#FFFFFF' },
  cartBarCta: { ...typography.label, color: '#FFFFFF' },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  fabRaised: { bottom: 92 },
});
