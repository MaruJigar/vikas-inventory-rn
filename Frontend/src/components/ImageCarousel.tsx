import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { colors, radius, spacing } from '@/theme';

interface Props {
  urls: string[];
  /** Square edge length of the image box; also each page's width. */
  size: number;
  /** Optional custom height (defaults to `size` for a square frame). */
  height?: number;
  /** When true, tapping an image opens a full-screen lightbox modal. */
  expandable?: boolean;
}

function getTouchDistance(
  t0: { pageX: number; pageY: number },
  t1: { pageX: number; pageY: number },
): number {
  return Math.hypot(t1.pageX - t0.pageX, t1.pageY - t0.pageY);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function ZoomableLightboxSlide({
  url,
  width,
  height,
  zoom,
  onZoomChange,
}: {
  url: string;
  width: number;
  height: number;
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  const offsetRef = useRef(offset);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef(1);
  const panStartOffsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    zoomRef.current = zoom;
    if (zoom <= 1) {
      const zero = { x: 0, y: 0 };
      offsetRef.current = zero;
      setOffset(zero);
    } else {
      const maxX = (width * (zoom - 1)) / 2;
      const maxY = (height * (zoom - 1)) / 2;
      const clamped = {
        x: clamp(offsetRef.current.x, -maxX, maxX),
        y: clamp(offsetRef.current.y, -maxY, maxY),
      };
      offsetRef.current = clamped;
      setOffset(clamped);
    }
  }, [zoom, width, height]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: (evt) =>
          evt.nativeEvent.touches.length === 2 || zoomRef.current > 1,
        onMoveShouldSetPanResponder: (evt) =>
          evt.nativeEvent.touches.length === 2 || zoomRef.current > 1,
        onPanResponderGrant: (evt) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length === 2) {
            pinchStartDistRef.current = getTouchDistance(touches[0], touches[1]);
            pinchStartZoomRef.current = zoomRef.current;
          } else {
            pinchStartDistRef.current = null;
            panStartOffsetRef.current = { ...offsetRef.current };
          }
        },
        onPanResponderMove: (evt, gestureState) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length === 2) {
            const dist = getTouchDistance(touches[0], touches[1]);
            if (pinchStartDistRef.current === null) {
              pinchStartDistRef.current = dist;
              pinchStartZoomRef.current = zoomRef.current;
              return;
            }
            if (pinchStartDistRef.current > 0) {
              const rawNext =
                pinchStartZoomRef.current * (dist / pinchStartDistRef.current);
              const nextZoom = Number(clamp(rawNext, 1, 3).toFixed(2));
              zoomRef.current = nextZoom;
              onZoomChange(nextZoom);
            }
            return;
          }

          if (zoomRef.current > 1) {
            const maxX = (width * (zoomRef.current - 1)) / 2;
            const maxY = (height * (zoomRef.current - 1)) / 2;
            const nextOffset = {
              x: clamp(panStartOffsetRef.current.x + gestureState.dx, -maxX, maxX),
              y: clamp(panStartOffsetRef.current.y + gestureState.dy, -maxY, maxY),
            };
            offsetRef.current = nextOffset;
            setOffset(nextOffset);
          }
        },
        onPanResponderRelease: () => {
          pinchStartDistRef.current = null;
          if (zoomRef.current < 1.05) {
            zoomRef.current = 1;
            onZoomChange(1);
          }
        },
        onPanResponderTerminate: () => {
          pinchStartDistRef.current = null;
        },
      }),
    [width, height, onZoomChange],
  );

  return (
    <View
      style={{
        width,
        height,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
      }}
      {...panResponder.panHandlers}
    >
      <Image
        source={{ uri: url }}
        style={{
          width,
          height,
          transform: [
            { translateX: offset.x },
            { translateY: offset.y },
            { scale: zoom },
          ],
        }}
        resizeMode="contain"
      />
    </View>
  );
}

/**
 * Inline swipeable image strip for list cards. Products keep several photos in
 * one comma-separated column, so this pages through them in place.
 *
 * Every dimension is an explicit number rather than a percentage: paging
 * measures against the scroll view's own width, and a percentage inside a
 * centered flex parent collapses to content width, which silently kills the
 * swipe.
 */
export function ImageCarousel({
  urls,
  size,
  height,
  expandable = false,
}: Props) {
  const { width: windowWidth } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [lightboxWidth, setLightboxWidth] = useState(() =>
    Math.max(280, Math.floor(windowWidth - spacing.md * 2)),
  );
  const [lightboxHeight, setLightboxHeight] = useState(460);
  const scrollRef = useRef<ScrollView>(null);
  const lightboxScrollRef = useRef<ScrollView>(null);

  const zoomIn = useCallback(
    () => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1)))),
    [],
  );
  const zoomOut = useCallback(
    () => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1)))),
    [],
  );
  const resetZoom = useCallback(() => setZoom(1), []);

  const openLightbox = useCallback(
    (startIndex: number) => {
      if (!expandable) return;
      setZoom(1);
      setLightboxIndex(startIndex);
      setLightboxOpen(true);
      setTimeout(() => {
        lightboxScrollRef.current?.scrollTo({
          x: startIndex * lightboxWidth,
          animated: false,
        });
      }, 0);
    },
    [expandable, lightboxWidth],
  );

  const onLightboxScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (lightboxWidth <= 0) return;
      const next = Math.round(e.nativeEvent.contentOffset.x / lightboxWidth);
      const clamped = Math.max(0, Math.min(next, urls.length - 1));
      setLightboxIndex((prev) => {
        if (prev !== clamped) setZoom(1);
        return prev === clamped ? prev : clamped;
      });
    },
    [lightboxWidth, urls.length],
  );

  const goToLightbox = useCallback(
    (i: number) => {
      const clamped = Math.max(0, Math.min(i, urls.length - 1));
      setZoom(1);
      setLightboxIndex(clamped);
      lightboxScrollRef.current?.scrollTo({
        x: clamped * lightboxWidth,
        animated: true,
      });
    },
    [lightboxWidth, urls.length],
  );

  // `onScroll` — NOT `onMomentumScrollEnd`, which never fires on react-native-web
  // because web scrolling has no momentum phase. Without this the dots freeze
  // on the first page even though the image moved.
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = Math.round(e.nativeEvent.contentOffset.x / size);
      setIndex((prev) => (prev === next ? prev : next));
    },
    [size],
  );

  const goTo = useCallback(
    (i: number) => {
      const clamped = Math.max(0, Math.min(i, urls.length - 1));
      setIndex(clamped);
      scrollRef.current?.scrollTo({ x: clamped * size, animated: true });
    },
    [size, urls.length],
  );

  if (urls.length === 0) return null;

  const box = { width: size, height: height ?? size };

  const lightboxModal = expandable ? (
    <Modal
      visible={lightboxOpen}
      transparent
      animationType="fade"
      onRequestClose={() => setLightboxOpen(false)}
    >
      <View style={styles.lightboxBackdrop}>
        <Pressable
          style={styles.lightboxClose}
          onPress={() => setLightboxOpen(false)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Close image"
        >
          <Ionicons name="close" size={26} color="#FFFFFF" />
        </Pressable>

        <View
          style={styles.lightboxBody}
          onLayout={(e) => {
            const w = Math.floor(e.nativeEvent.layout.width);
            const h = Math.floor(e.nativeEvent.layout.height);
            if (w > 0 && w !== lightboxWidth) setLightboxWidth(w);
            if (h > 0 && h !== lightboxHeight) setLightboxHeight(h);
          }}
        >
          <ScrollView
            ref={lightboxScrollRef}
            horizontal
            pagingEnabled
            scrollEnabled={zoom === 1}
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={onLightboxScroll}
            style={{ width: lightboxWidth, height: '100%' }}
          >
            {urls.map((url, i) => (
              <ZoomableLightboxSlide
                key={`lb-${url}-${i}`}
                url={url}
                width={lightboxWidth}
                height={lightboxHeight}
                zoom={zoom}
                onZoomChange={setZoom}
              />
            ))}
          </ScrollView>

          {urls.length > 1 ? (
            <>
              {lightboxIndex > 0 ? (
                <Pressable
                  style={[styles.lightboxArrow, styles.lightboxArrowLeft]}
                  onPress={() => goToLightbox(lightboxIndex - 1)}
                  hitSlop={10}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
                </Pressable>
              ) : null}
              {lightboxIndex < urls.length - 1 ? (
                <Pressable
                  style={[styles.lightboxArrow, styles.lightboxArrowRight]}
                  onPress={() => goToLightbox(lightboxIndex + 1)}
                  hitSlop={10}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
                </Pressable>
              ) : null}
            </>
          ) : null}
        </View>

        <View style={styles.lightboxFooter}>
          <View style={styles.zoomControls}>
            <Pressable
              onPress={zoomOut}
              disabled={zoom <= 1}
              style={[styles.zoomBtn, zoom <= 1 && styles.zoomBtnDisabled]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Zoom out"
            >
              <Ionicons name="remove-outline" size={20} color="#FFFFFF" />
            </Pressable>

            <Pressable
              onPress={resetZoom}
              style={styles.zoomBadge}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Reset zoom"
            >
              <Text style={styles.zoomBadgeText}>{Number(zoom.toFixed(1))}×</Text>
            </Pressable>

            <Pressable
              onPress={zoomIn}
              disabled={zoom >= 3}
              style={[styles.zoomBtn, zoom >= 3 && styles.zoomBtnDisabled]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Zoom in"
            >
              <Ionicons name="add-outline" size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          {urls.length > 1 ? (
            <Text style={styles.lightboxCounter}>
              {lightboxIndex + 1} / {urls.length}
            </Text>
          ) : null}
        </View>
      </View>
    </Modal>
  ) : null;

  // One photo needs no scroll view at all.
  if (urls.length === 1) {
    return (
      <>
        <View style={[styles.frame, box]}>
          {expandable ? (
            <Pressable
              onPress={() => openLightbox(0)}
              accessibilityRole="button"
              accessibilityLabel="View full screen image"
            >
              <Image source={{ uri: urls[0] }} style={box} resizeMode="contain" />
            </Pressable>
          ) : (
            <Image source={{ uri: urls[0] }} style={box} resizeMode="contain" />
          )}
        </View>
        {lightboxModal}
      </>
    );
  }

  return (
    <>
      <View style={{ width: size }}>
        <View style={[styles.frame, box]}>
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            nestedScrollEnabled
            directionalLockEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={onScroll}
            style={box}
          >
            {urls.map((url, i) =>
              expandable ? (
                <Pressable
                  key={`${url}-${i}`}
                  onPress={() => openLightbox(i)}
                  accessibilityRole="button"
                  accessibilityLabel="View full screen image"
                >
                  <Image source={{ uri: url }} style={box} resizeMode="contain" />
                </Pressable>
              ) : (
                <Image
                  key={`${url}-${i}`}
                  source={{ uri: url }}
                  style={box}
                  resizeMode="contain"
                />
              ),
            )}
          </ScrollView>

        {/* A mouse can't drag-scroll a container, so web needs real controls.
            Touch devices keep the plain swipe. */}
        {Platform.OS === 'web' ? (
          <>
            {index > 0 ? (
              <Pressable
                style={[styles.arrow, styles.arrowLeft]}
                onPress={() => goTo(index - 1)}
                accessibilityRole="button"
              >
                <Ionicons name="chevron-back" size={14} color="#FFFFFF" />
              </Pressable>
            ) : null}
            {index < urls.length - 1 ? (
              <Pressable
                style={[styles.arrow, styles.arrowRight]}
                onPress={() => goTo(index + 1)}
                accessibilityRole="button"
              >
                <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
              </Pressable>
            ) : null}
          </>
        ) : null}
      </View>

      {/* Below the image, not overlaid — dots on top of a small thumbnail are
          unreadable and cover the photo. Tappable so there's always a way to
          change page even if the gesture fails. */}
      <View style={styles.dots}>
        {urls.map((url, i) => (
          <Pressable
            key={`${url}-dot-${i}`}
            onPress={() => goTo(i)}
            hitSlop={6}
            accessibilityRole="button"
          >
            <View style={[styles.dot, i === index && styles.dotActive]} />
          </Pressable>
        ))}
      </View>
    </View>
    {lightboxModal}
    </>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
    marginTop: spacing.xs,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  dotActive: { backgroundColor: colors.primary },
  arrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -11,
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowLeft: { left: 2 },
  arrowRight: { right: 2 },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.94)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  lightboxClose: {
    position: 'absolute',
    top: spacing.xl,
    right: spacing.lg,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxBody: {
    width: '100%',
    height: '82%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxImage: {
    width: '100%',
    height: '100%',
  },
  lightboxArrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxArrowLeft: { left: spacing.xs },
  lightboxArrowRight: { right: spacing.xs },
  lightboxFooter: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  zoomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
  },
  zoomBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBtnDisabled: {
    opacity: 0.35,
  },
  zoomBadge: {
    minWidth: 42,
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  zoomBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  lightboxCounter: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
