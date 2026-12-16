import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { colors, radius, spacing, typography } from '@/theme';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatYmd(year: number, month0: number, day: number): string {
  return `${year}-${pad2(month0 + 1)}-${pad2(day)}`;
}

function getTodayYmdIst(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

function parseInitialYm(value?: string): { year: number; month: number } {
  const match = value && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) {
    return { year: Number(match[1]), month: Number(match[2]) - 1 };
  }
  const today = getTodayYmdIst().split('-');
  return { year: Number(today[0]), month: Number(today[1]) - 1 };
}

/**
 * Cross-platform (Web, iOS, Android) calendar date picker field storing `YYYY-MM-DD`.
 */
export function DatePickerField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (ymd: string) => void;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const initialYm = parseInitialYm(value);
  const [viewYear, setViewYear] = useState(initialYm.year);
  const [viewMonth, setViewMonth] = useState(initialYm.month);
  const todayYmd = getTodayYmdIst();

  const openModal = () => {
    const ym = parseInitialYm(value);
    setViewYear(ym.year);
    setViewMonth(ym.month);
    setOpen(true);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const cells = useMemo(() => {
    const firstDayOfWeek = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const grid: Array<{ day: number | null; ymd?: string }> = [];
    for (let i = 0; i < firstDayOfWeek; i++) grid.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      grid.push({ day: d, ymd: formatYmd(viewYear, viewMonth, d) });
    }
    while (grid.length % 7 !== 0) grid.push({ day: null });
    return grid;
  }, [viewYear, viewMonth]);

  return (
    <>
      <Pressable
        onPress={openModal}
        style={styles.trigger}
        accessibilityRole="button"
        accessibilityLabel={placeholder}
      >
        <Ionicons
          name="calendar-outline"
          size={15}
          color={value ? colors.primary : colors.textMuted}
        />
        <Text
          style={[styles.triggerText, !value && styles.triggerPlaceholder]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        {value ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Clear date"
          >
            <Ionicons name="close-circle" size={15} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.header}>
              <Pressable onPress={prevMonth} hitSlop={8} style={styles.navBtn}>
                <Ionicons name="chevron-back" size={20} color={colors.text} />
              </Pressable>
              <Text style={styles.headerTitle}>
                {MONTHS[viewMonth]} {viewYear}
              </Text>
              <Pressable onPress={nextMonth} hitSlop={8} style={styles.navBtn}>
                <Ionicons name="chevron-forward" size={20} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={styles.weekday}>
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((cell, idx) => {
                if (!cell.day || !cell.ymd) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }
                const selected = cell.ymd === value;
                const isToday = cell.ymd === todayYmd;
                return (
                  <Pressable
                    key={cell.ymd}
                    onPress={() => {
                      onChange(cell.ymd!);
                      setOpen(false);
                    }}
                    style={[
                      styles.dayCell,
                      isToday && !selected && styles.todayCell,
                      selected && styles.selectedCell,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isToday && !selected && styles.todayText,
                        selected && styles.selectedText,
                      ]}
                    >
                      {cell.day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.footer}>
              <Pressable
                onPress={() => {
                  onChange('');
                  setOpen(false);
                }}
                style={styles.footerBtn}
              >
                <Text style={styles.footerMuted}>Clear</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  onChange(todayYmd);
                  setOpen(false);
                }}
                style={styles.footerBtn}
              >
                <Text style={styles.footerPrimary}>Today</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flex: 1,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.surface,
  },
  triggerText: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
  },
  triggerPlaceholder: {
    color: colors.textMuted,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  navBtn: {
    padding: spacing.xs,
    borderRadius: radius.sm,
  },
  headerTitle: {
    ...typography.title,
    color: colors.text,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekday: {
    width: '14.285%',
    textAlign: 'center',
    ...typography.caption,
    fontWeight: '600',
    color: colors.textMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  todayCell: {
    borderWidth: 1,
    borderColor: colors.primary,
  },
  selectedCell: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '500',
  },
  todayText: {
    color: colors.primary,
    fontWeight: '700',
  },
  selectedText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  footerMuted: {
    ...typography.label,
    color: colors.textMuted,
  },
  footerPrimary: {
    ...typography.label,
    color: colors.primary,
  },
});
