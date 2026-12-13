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
  const [lightboxWidth, setLightboxWidth] = useState(() =>
    Math.max(280, Math.floor(windowWidth - spacing.md * 2)),
  );
  const scrollRef = useRef<ScrollView>(null);
  const lightboxScrollRef = useRef<ScrollView>(null);

  const openLightbox = useCallback(
    (startIndex: number) => {
      if (!expandable) return;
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
      setLightboxIndex((prev) => (prev === clamped ? prev : clamped));
    },
    [lightboxWidth, urls.length],
  );

  const goToLightbox = useCallback(
    (i: number) => {
      const clamped = Math.max(0, Math.min(i, urls.length - 1));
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
            if (w > 0 && w !== lightboxWidth) setLightboxWidth(w);
          }}
        >
          <ScrollView
            ref={lightboxScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={onLightboxScroll}
            style={{ width: lightboxWidth, height: '100%' }}
          >
            {urls.map((url, i) => (
              <View
                key={`lb-${url}-${i}`}
                style={{ width: lightboxWidth, height: '100%' }}
              >
                <Image
                  source={{ uri: url }}
                  style={styles.lightboxImage}
                  resizeMode="contain"
                />
              </View>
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

        {urls.length > 1 ? (
          <Text style={styles.lightboxCounter}>
            {lightboxIndex + 1} / {urls.length}
          </Text>
        ) : null}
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
  lightboxCounter: {
    marginTop: spacing.md,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
