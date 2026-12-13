import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';

import { Screen, Card, ImageCarousel, Button, QuantityStepper } from '@/components';
import { colors, radius, spacing, typography } from '@/theme';
import { resolveMediaUrls } from '@/lib/media';
import { useIsWide } from '@/lib/useIsWide';
import { notify } from '@/lib/dialog';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useVisitStore } from '@/store/useVisitStore';
import {
  availableUnits,
  distributorUnitPrice,
  formatINR,
  manufacturerName,
  toNum,
} from '@/features/products/pricing';
import type { HomeScreenProps } from '@/navigation/types';

function DetailRow({
  icon,
  label,
  value,
  divider = true,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string | null;
  divider?: boolean;
}) {
  if (!value) return null;
  return (
    <View style={[styles.row, divider && styles.rowDivider]}>
      <View style={styles.rowLeft}>
        <Ionicons name={icon} size={16} color={colors.textMuted} />
        <Text style={styles.rowLabel}>{label}</Text>
      </View>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export function ProductDetailScreen({
  route,
  navigation,
}: HomeScreenProps<'ProductDetail'>) {
  const { t } = useTranslation();
  const { product } = route.params;
  const isWide = useIsWide();

  const isDistributor = useAuthStore((s) => s.user?.role) === 'DISTRIBUTOR_ADMIN';
  const activeVisit = useVisitStore((s) => s.activeVisit);
  const canAdd = !!activeVisit;
  const cartQty = useCartStore((s) => s.items[product.id]?.qty ?? 0);
  const addToCart = useCartStore((s) => s.add);
  const setCartQty = useCartStore((s) => s.setQty);

  const mrp = toNum(product.mrp);
  const price = distributorUnitPrice(product);
  const discounted = price < mrp && mrp > 0;
  const savingsPct = discounted ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const distributorPct = toNum(product.distributor_discount_percent);
  const specialPct = toNum(product.special_discount_percent);
  const gstPct = toNum(product.gst_percent);
  const stock = availableUnits(product);
  const imageUrls = resolveMediaUrls(product.product_image_url, product.updated_at);
  const manufacturer = manufacturerName(product);
  const [galleryWidth, setGalleryWidth] = useState(isWide ? 420 : 320);
  const galleryHeight = isWide ? 360 : Math.min(galleryWidth, 320);

  const stockCap = isDistributor ? stock : null;
  const outOfStock = stockCap != null && stockCap < 1;

  const addBar = !canAdd ? (
    <View style={[styles.actionBar, styles.hintBar]}>
      <Ionicons
        name="information-circle-outline"
        size={16}
        color={colors.textMuted}
      />
      <Text style={styles.hintText}>{t('products.visitToAdd')}</Text>
    </View>
  ) : (
    <View style={styles.actionBar}>
      {cartQty === 0 ? (
        <View style={styles.actionBarRow}>
          <View style={styles.barPriceWrap}>
            <Text style={styles.barPrice}>{formatINR(price)}</Text>
            {product.unit ? (
              <Text style={styles.barUnit}>/ {product.unit}</Text>
            ) : null}
          </View>
          <Button
            label={outOfStock ? t('products.outOfStock') : t('products.addToCart')}
            icon="add"
            disabled={outOfStock}
            style={styles.flex1}
            onPress={() => addToCart(product)}
          />
        </View>
      ) : (
        <View style={styles.actionBarRow}>
          <QuantityStepper
            qty={cartQty}
            max={stockCap ?? undefined}
            onChange={(next) => setCartQty(product, next)}
            onExceedMax={(m) => notify(t('products.maxStock', { count: m }))}
          />
          <Button
            label={t('products.viewCart')}
            variant="secondary"
            style={styles.flex1}
            onPress={() => navigation.navigate('Cart')}
          />
        </View>
      )}
    </View>
  );

  const galleryBlock = (
    <View
      style={isWide ? styles.galleryWrapWide : styles.galleryWrap}
      onLayout={(e) => {
        const w = Math.floor(e.nativeEvent.layout.width);
        if (w > 0 && w !== galleryWidth) setGalleryWidth(w);
      }}
    >
      {imageUrls.length > 0 ? (
        <>
          <ImageCarousel
            urls={imageUrls}
            size={galleryWidth}
            height={galleryHeight}
            expandable
          />
          <View style={styles.zoomHint}>
            <Ionicons name="expand-outline" size={13} color={colors.textMuted} />
            <Text style={styles.zoomHintText}>Tap image to zoom</Text>
          </View>
        </>
      ) : (
        <View
          style={[
            styles.imagePlaceholder,
            { width: galleryWidth, height: galleryHeight },
          ]}
        >
          <Ionicons name="cube-outline" size={48} color={colors.textMuted} />
        </View>
      )}
    </View>
  );

  const headerAndPriceBlock = (
    <View style={isWide ? styles.wideInfoCol : undefined}>
      {/* Badges row */}
      <View style={styles.badgesRow}>
        {product.category?.name ? (
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{product.category.name}</Text>
          </View>
        ) : null}
        {stock != null ? (
          <View
            style={[
              styles.stockBadge,
              outOfStock ? styles.stockBadgeOut : styles.stockBadgeIn,
            ]}
          >
            <View
              style={[
                styles.stockDot,
                { backgroundColor: outOfStock ? colors.danger : colors.success },
              ]}
            />
            <Text
              style={[
                styles.stockBadgeText,
                { color: outOfStock ? colors.danger : colors.success },
              ]}
            >
              {outOfStock
                ? t('products.outOfStock')
                : t('products.inStock', { count: stock })}
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={[typography.h1, styles.name]}>{product.name}</Text>

      {manufacturer ? (
        <View style={styles.manufacturerRow}>
          <Ionicons name="business-outline" size={14} color={colors.textMuted} />
          <Text style={styles.manufacturerText}>{manufacturer}</Text>
        </View>
      ) : null}

      {/* Pricing Card */}
      <Card style={styles.priceCard}>
        <View style={styles.priceTopRow}>
          <View style={styles.priceGroup}>
            <Text style={styles.price}>{formatINR(price)}</Text>
            {product.unit ? (
              <Text style={styles.unit}>/ {product.unit}</Text>
            ) : null}
          </View>
          {discounted && savingsPct > 0 ? (
            <View style={styles.savingsPill}>
              <Text style={styles.savingsText}>{savingsPct}% OFF</Text>
            </View>
          ) : null}
        </View>

        {discounted ? (
          <View style={styles.mrpRow}>
            <Text style={styles.mrpLabel}>{t('products.details.mrp')}:</Text>
            <Text style={styles.mrp}>{formatINR(mrp)}</Text>
          </View>
        ) : null}

        <Text style={styles.priceNote}>{t('products.details.priceNote')}</Text>

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>{t('products.details.mrp')}</Text>
            <Text style={styles.metricVal}>{formatINR(mrp)}</Text>
          </View>
          {distributorPct > 0 ? (
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>
                {t('products.details.distributorDiscount')}
              </Text>
              <Text style={styles.metricVal}>{distributorPct}%</Text>
            </View>
          ) : null}
          {specialPct > 0 ? (
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>
                {t('products.details.specialDiscount')}
              </Text>
              <Text style={styles.metricVal}>{specialPct}%</Text>
            </View>
          ) : null}
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>{t('products.details.gst')}</Text>
            <Text style={styles.metricVal}>{gstPct}%</Text>
          </View>
        </View>
      </Card>
    </View>
  );

  return (
    <Screen edges={[]} floatingAction={addBar}>
      {isWide ? (
        <View style={styles.wideTopGrid}>
          {galleryBlock}
          {headerAndPriceBlock}
        </View>
      ) : (
        <>
          {galleryBlock}
          {headerAndPriceBlock}
        </>
      )}

      {product.description ? (
        <Card style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="document-text-outline"
              size={18}
              color={colors.primary}
            />
            <Text style={styles.sectionTitle}>
              {t('products.details.description')}
            </Text>
          </View>
          <Text style={styles.description}>{product.description}</Text>
        </Card>
      ) : null}

      <Card style={styles.card}>
        <View style={styles.sectionHeader}>
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={colors.primary}
          />
          <Text style={styles.sectionTitle}>
            {t('products.details.sectionInfo')}
          </Text>
        </View>
        <View style={styles.rows}>
          <DetailRow
            icon="pricetag-outline"
            label={t('products.details.category')}
            value={product.category?.name}
          />
          <DetailRow
            icon="barcode-outline"
            label={t('products.details.sku')}
            value={product.sku}
          />
          <DetailRow
            icon="receipt-outline"
            label={t('products.details.hsn')}
            value={product.hsn_code}
          />
          <DetailRow
            icon="layers-outline"
            label={t('products.details.stock')}
            value={
              stock != null
                ? t('products.inStock', { count: stock })
                : product.unit
            }
          />
          <DetailRow
            icon="person-outline"
            label={t('products.details.source')}
            value={
              product.product_source === 'DISTRIBUTOR_CREATED'
                ? t('products.details.sourceDistributor')
                : t('products.details.sourceManufacturer')
            }
            divider={false}
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wideTopGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  wideInfoCol: {
    flex: 1,
  },
  galleryWrap: {
    width: '100%',
    marginTop: spacing.xs,
    alignItems: 'center',
  },
  galleryWrapWide: {
    width: '44%',
    maxWidth: 460,
    alignItems: 'center',
  },
  zoomHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.xs,
  },
  zoomHintText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  imagePlaceholder: {
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  categoryBadge: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  categoryBadgeText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
  stockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  stockBadgeIn: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  stockBadgeOut: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
  },
  stockBadgeText: {
    ...typography.caption,
    fontWeight: '600',
  },
  name: {
    marginTop: spacing.sm,
  },
  manufacturerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.xs,
  },
  manufacturerText: {
    ...typography.body,
    color: colors.textMuted,
  },
  priceCard: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  priceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  priceGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  price: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
  },
  unit: {
    ...typography.body,
    color: colors.textMuted,
  },
  savingsPill: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  savingsText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.success,
  },
  mrpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  mrpLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  mrp: {
    ...typography.caption,
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  priceNote: {
    ...typography.caption,
    color: colors.textMuted,
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  metricBox: {
    minWidth: 92,
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  metricLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  metricVal: {
    ...typography.title,
    color: colors.text,
    marginTop: 2,
  },
  card: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    ...typography.title,
  },
  rows: {
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowLabel: {
    ...typography.body,
    color: colors.textMuted,
  },
  rowValue: {
    ...typography.body,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  description: {
    ...typography.body,
    color: colors.text,
    lineHeight: 22,
  },
  actionBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  actionBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  barPriceWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  barPrice: {
    ...typography.h2,
    color: colors.text,
  },
  barUnit: {
    ...typography.caption,
    color: colors.textMuted,
  },
  hintBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  hintText: {
    ...typography.caption,
    color: colors.textMuted,
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
});
