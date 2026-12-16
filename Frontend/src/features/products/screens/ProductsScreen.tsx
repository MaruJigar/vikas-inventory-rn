import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';

import { Screen, Input, EmptyState, Spinner } from '@/components';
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
} from '@/features/products/hooks';
import {
  ProductSortFilterBar,
  useProductSortFilterState,
} from '@/features/products/components/ProductSortFilterBar';
import { ProductCard } from '@/features/products/components/ProductCard';
import { useCartStore } from '@/store/useCartStore';
import { computeCartTotals, formatINR } from '@/features/products/pricing';
import type { Product } from '@/types/product';
import type { HomeScreenProps } from '@/navigation/types';

export function ProductsScreen({
  navigation,
  route,
}: HomeScreenProps<'Products'>) {
  const { t } = useTranslation();
  const isDistributor = useAuthStore((s) => s.user?.role) === 'DISTRIBUTOR_ADMIN';
  const activeVisit = useVisitStore((s) => s.activeVisit);
  const canAdd = !!activeVisit; // add-to-cart only during an active shop visit
  const [query, setQuery] = useState('');
  const [ownOnly, setOwnOnly] = useState(false);
  const search = useDebouncedValue(query.trim(), 350);

  const routeCategoryId = route.params?.categoryId;
  const routeCategoryName = route.params?.categoryName;
  const sortFilter = useProductSortFilterState(routeCategoryId);
  const { setSelectedCategoryId, activeFilterCount } = sortFilter;

  React.useEffect(() => {
    setSelectedCategoryId(routeCategoryId);
  }, [routeCategoryId, setSelectedCategoryId]);

  React.useEffect(() => {
    if (routeCategoryName) navigation.setOptions({ title: routeCategoryName });
  }, [routeCategoryName, navigation]);

  const queryFilters = useMemo(
    () => ({
      search: search || undefined,
      ownOnly: isDistributor && ownOnly,
      ...sortFilter.queryFilters,
    }),
    [search, isDistributor, ownOnly, sortFilter.queryFilters],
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
        onOpenDetails={() =>
          navigation.navigate('ProductDetail', { product: item })
        }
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

  return (
    <Screen scroll={false} edges={[]}>
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder={t('products.searchPlaceholder')}
        autoCapitalize="none"
        returnKeyType="search"
      />

      <ProductSortFilterBar
        state={sortFilter}
        onResetAll={() => {
          setQuery('');
          setOwnOnly(false);
        }}
      />

      {isDistributor ? (
        <View style={styles.filterRow}>
          <Pressable
            onPress={() => setOwnOnly((v) => !v)}
            style={[styles.filterChip, ownOnly && styles.filterChipActive]}
            accessibilityRole="button"
          >
            <Ionicons
              name={ownOnly ? 'checkmark-circle' : 'ellipse-outline'}
              size={16}
              color={ownOnly ? '#FFFFFF' : colors.textMuted}
            />
            <Text
              style={[
                styles.filterChipText,
                ownOnly && styles.filterChipTextActive,
              ]}
            >
              {t('products.myProducts')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {!canAdd ? (
        <View style={styles.hint}>
          <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} />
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
          // Scoped to a category → the new product goes into that category.
          onPress={() =>
            navigation.navigate('AddProduct', {
              categoryId: routeCategoryId,
              categoryName: routeCategoryName,
            })
          }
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
  listContent: { paddingBottom: spacing.xxl * 2.5, flexGrow: 1 },
  footer: { paddingVertical: spacing.lg },
  filterRow: { flexDirection: 'row', marginBottom: spacing.sm },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: { ...typography.label, color: colors.textMuted },
  filterChipTextActive: { color: '#FFFFFF' },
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
    // Wraps to a second line for large orders rather than clipping the total.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    rowGap: spacing.xs,
    columnGap: spacing.md,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  // Count and total sit side by side while they fit; a large order pushes the
  // total + CTA onto a second line instead of clipping them off the pill.
  cartBarText: { ...typography.title, color: '#FFFFFF', flexShrink: 1 },
  cartBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.md,
    flexGrow: 1,
    minWidth: 176,
  },
  cartBarTotal: { ...typography.title, color: '#FFFFFF', flexShrink: 1 },
  cartBarCta: { ...typography.label, color: '#FFFFFF', flexShrink: 0 },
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
