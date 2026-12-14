import React, { useCallback, useRef, useState } from 'react';
import {
  Image,
  Modal,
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
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import {
  ResumableZoom,
  type ResumableZoomRefType,
  type SwipeDirection,
} from 'react-native-zoom-toolkit';
import Ionicons from '@expo/vector-icons/Ionicons';

import { colors, radius, spacing } from '@/theme';

interface Props {
  urls: string[];
  /** Square edge length of the image box; also each page's width. */
  size: number;
  /** Optional custom height (defaults to `size` for a square frame). */
  height?: number;
  /** When true, tapping an image opens a full-screen zoomable Gallery modal. */
  expandable?: boolean;
}

/**
 * Inline swipeable image strip for list cards and product detail pages.
 * When `expandable` is true, tapping an image opens a full-screen
 * `react-native-zoom-toolkit` Gallery supporting pinch-to-zoom, double-tap
 * zoom, panning, and swipe navigation.
 */
export function ImageCarousel({
  urls,
  size,
  height,
  expandable = false,
}: Props) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const zoomRef = useRef<ResumableZoomRefType>(null);

  const openLightbox = useCallback(
    (startIndex: number) => {
      if (!expandable) return;
      setLightboxIndex(startIndex);
      setLightboxOpen(true);
      setTimeout(() => {
        zoomRef.current?.reset(false);
      }, 0);
    },
    [expandable],
  );

  const goToLightbox = useCallback(
    (i: number) => {
      const clamped = Math.max(0, Math.min(i, urls.length - 1));
      setLightboxIndex(clamped);
      zoomRef.current?.reset(false);
    },
    [urls.length],
  );

  const handleSwipe = useCallback(
    (direction: SwipeDirection) => {
      if (urls.length <= 1) return;
      if (direction === 'left' && lightboxIndex < urls.length - 1) {
        goToLightbox(lightboxIndex + 1);
      } else if (direction === 'right' && lightboxIndex > 0) {
        goToLightbox(lightboxIndex - 1);
      }
    },
    [urls.length, lightboxIndex, goToLightbox],
  );

  // `onScroll` — NOT `onMomentumScrollEnd`, which never fires on react-native-web
  // because web scrolling has no momentum phase.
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
      <GestureHandlerRootView style={styles.lightboxBackdrop}>
        <Pressable
          style={styles.lightboxClose}
          onPress={() => setLightboxOpen(false)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Close image"
        >
          <Ionicons name="close" size={26} color="#FFFFFF" />
        </Pressable>

        <View style={styles.lightboxBody}>
          <ResumableZoom
            ref={zoomRef}
            minScale={1}
            maxScale={4}
            tapsEnabled
            panEnabled
            pinchEnabled
            onSwipe={(direction) => {
              'worklet';
              scheduleOnRN(handleSwipe, direction);
            }}
          >
            <Image
              source={{ uri: urls[lightboxIndex] ?? urls[0] }}
              style={{
                width: Math.max(280, windowWidth - spacing.md * 2),
                height: Math.max(280, Math.floor(windowHeight * 0.78)),
              }}
              resizeMode="contain"
            />
          </ResumableZoom>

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

        {urls.length > 1 ? (
          <View style={styles.lightboxFooter}>
            <Text style={styles.lightboxCounter}>
              {lightboxIndex + 1} / {urls.length}
            </Text>
          </View>
        ) : null}
      </GestureHandlerRootView>
    </Modal>
  ) : null;

  if (urls.length === 1) {
    return (
      <>
        <View style={[styles.frame, box]}>
          {expandable ? (
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                openLightbox(0);
              }}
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
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    openLightbox(i);
                  }}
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

          {Platform.OS === 'web' ? (
            <>
              {index > 0 ? (
                <Pressable
                  style={[styles.arrow, styles.arrowLeft]}
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    goTo(index - 1);
                  }}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-back" size={14} color="#FFFFFF" />
                </Pressable>
              ) : null}
              {index < urls.length - 1 ? (
                <Pressable
                  style={[styles.arrow, styles.arrowRight]}
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    goTo(index + 1);
                  }}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
                </Pressable>
              ) : null}
            </>
          ) : null}
        </View>

        <View style={styles.dots}>
          {urls.map((url, i) => (
            <Pressable
              key={`${url}-dot-${i}`}
              onPress={(e) => {
                e?.stopPropagation?.();
                goTo(i);
              }}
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
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxClose: {
    position: 'absolute',
    top: spacing.xl,
    right: spacing.lg,
    zIndex: 20,
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxBody: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxSlide: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  lightboxImage: {
    width: '100%',
    height: '100%',
  },
  lightboxArrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -22,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxArrowLeft: { left: spacing.sm },
  lightboxArrowRight: { right: spacing.sm },
  lightboxFooter: {
    position: 'absolute',
    bottom: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxCounter: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
});
