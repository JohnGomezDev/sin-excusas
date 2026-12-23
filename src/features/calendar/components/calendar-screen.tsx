import { useCallback, useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { IconButton } from '@/components/ui/icon-button';
import { LoadingState } from '@/components/ui/loading-state';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SectionHeader } from '@/components/ui/section-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import {
  borderWidths,
  colors,
  fontWeights,
  fontSizes,
  iconSizes,
  layout,
  radii,
  spacing,
} from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useHousehold } from '@/features/household/hooks/use-household';
import { CalendarDayAgenda } from '@/features/calendar/components/calendar-day-agenda';
import { useHouseholdOccurrences } from '@/features/calendar/hooks/use-household-occurrences';
import {
  getCalendarNavigationBounds,
  getDayCellAccessibilityLabel,
  getMonthGridRange,
  groupOccurrencesByDate,
  isWithinGenerationWindow,
  shiftMonth,
  shiftWeek,
  summarizeCalendarDays,
} from '@/features/calendar/lib/calendar';
import { useBusinessDate } from '@/hooks/use-business-date';
import { es, formatMessage } from '@/i18n/es';
import {
  addDays,
  buildMonthGrid,
  buildWeekDays,
  formatLongDateWithYear,
  formatMonthYearLabel,
  formatWeekRangeLabel,
  getWeekRange,
} from '@/lib/dates';
import { getErrorDisplayMessage } from '@/lib/errors';
import type { DateOnly } from '@/types/date.types';
import type {
  CalendarDaySummary,
  CalendarMode,
} from '@/features/calendar/types/calendar.types';
import type { SegmentedOption } from '@/types/ui.types';

const MODE_OPTIONS: readonly SegmentedOption<CalendarMode>[] = [
  { label: es.calendar.modeWeek, value: 'week' },
  { label: es.calendar.modeMonth, value: 'month' },
];

type DayDotsProps = {
  summary: CalendarDaySummary | undefined;
  hasOwnTasks?: boolean;
};

function DayDots({ summary, hasOwnTasks = false }: DayDotsProps) {
  if (!summary || summary.total === 0) {
    return null;
  }
  const visible = Math.min(3, summary.total);
  const dots: string[] = [];
  for (let index = 0; index < visible; index += 1) {
    if (index < summary.overdue) {
      dots.push(colors.danger);
    } else if (index < summary.overdue + summary.completed) {
      dots.push(colors.success);
    } else {
      dots.push(colors.primary);
    }
  }
  return (
    <View style={styles.dotsRow}>
      {dots.map((color, index) => (
        <View key={`${color}-${index}`} style={[styles.dot, { backgroundColor: color }]} />
      ))}
      {summary.total > 3 ? (
        <AppText variant="caption" color={colors.textSecondary} style={styles.moreText}>
          {formatMessage(es.calendar.moreTasks, { count: summary.total - 3 })}
        </AppText>
      ) : null}
      {summary.swapped > 0 ? (
        <Ionicons
          name="swap-horizontal"
          size={iconSizes.sm}
          color={colors.info}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
      {hasOwnTasks ? (
        <Ionicons
          name="person"
          size={iconSizes.sm}
          color={colors.primary}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
    </View>
  );
}

function DayLegend() {
  const items: {
    label: string;
    color: string;
    icon?: 'swap-horizontal' | 'person';
  }[] = [
    { label: es.occurrences.statusLabels.pending, color: colors.primary },
    { label: es.occurrences.statusLabels.completed, color: colors.success },
    { label: es.occurrences.statusLabels.overdue, color: colors.danger },
    { label: es.common.status.swapped, color: colors.info, icon: 'swap-horizontal' },
    { label: es.calendar.dayCellOwnLegend, color: colors.primary, icon: 'person' },
  ];
  return (
    <Card style={styles.legendCard}>
      <AppText variant="label" color={colors.textSecondary}>
        {es.calendar.legendTitle}
      </AppText>
      <View style={styles.legendItems}>
        {items.map((item) => (
          <View key={item.label} style={styles.legendItem}>
            {item.icon ? (
              <Ionicons
                name={item.icon}
                size={iconSizes.sm}
                color={item.color}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            ) : (
              <View style={[styles.dot, { backgroundColor: item.color }]} />
            )}
            <AppText variant="caption" color={colors.textSecondary}>
              {item.label}
            </AppText>
          </View>
        ))}
      </View>
      <AppText variant="caption" color={colors.textTertiary}>
        {es.calendar.legendDots}
      </AppText>
    </Card>
  );
}

export function CalendarScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const userId = user?.id ?? null;
  const { businessDate, refreshBusinessDate } = useBusinessDate();
  const [mode, setMode] = useState<CalendarMode>('week');
  const [anchorDate, setAnchorDate] = useState<DateOnly>(businessDate);
  const [selectedDate, setSelectedDate] = useState<DateOnly>(businessDate);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const weekRange = useMemo(() => getWeekRange(anchorDate), [anchorDate]);
  const monthGridRange = useMemo(() => getMonthGridRange(anchorDate), [anchorDate]);

  const queryFrom = mode === 'week' ? weekRange.start : monthGridRange.from;
  const queryTo = mode === 'week' ? weekRange.end : monthGridRange.to;
  const occurrencesQuery = useHouseholdOccurrences(
    householdId,
    queryFrom,
    queryTo,
  );
  const occurrences = useMemo(
    () => occurrencesQuery.data ?? [],
    [occurrencesQuery.data],
  );

  const navigationBounds = useMemo(
    () => getCalendarNavigationBounds(businessDate, anchorDate),
    [anchorDate, businessDate],
  );

  const weekDays = useMemo(() => buildWeekDays(anchorDate), [anchorDate]);
  const monthGrid = useMemo(() => buildMonthGrid(anchorDate), [anchorDate]);
  const summaries = useMemo(() => {
    const dates =
      mode === 'week' ? weekDays : monthGrid.map((cell) => cell.date);
    return summarizeCalendarDays(dates, occurrences, businessDate);
  }, [businessDate, mode, monthGrid, occurrences, weekDays]);

  const selectedDayOccurrences = useMemo(
    () => occurrences.filter((occurrence) => occurrence.occurrence_date === selectedDate),
    [occurrences, selectedDate],
  );

  const monthGroups = useMemo(() => {
    const byDate = new Map(groupOccurrencesByDate(occurrences).map((g) => [g.date, g]));
    return monthGrid.map((cell) => ({
      cell,
      group: byDate.get(cell.date),
    }));
  }, [monthGrid, occurrences]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      refreshBusinessDate();
      await occurrencesQuery.refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [occurrencesQuery, refreshBusinessDate]);

  const handlePrev = () => {
    if (mode === 'week') {
      if (!navigationBounds.canGoPrevWeek) {
        return;
      }
      const next = shiftWeek(anchorDate, -1);
      setAnchorDate(next);
      setSelectedDate(addDays(selectedDate, -7));
    } else {
      if (!navigationBounds.canGoPrevMonth) {
        return;
      }
      const next = shiftMonth(anchorDate, -1);
      setAnchorDate(next);
      setSelectedDate(next);
    }
  };

  const handleNext = () => {
    if (mode === 'week') {
      if (!navigationBounds.canGoNextWeek) {
        return;
      }
      const next = shiftWeek(anchorDate, 1);
      setAnchorDate(next);
      setSelectedDate(addDays(selectedDate, 7));
    } else {
      if (!navigationBounds.canGoNextMonth) {
        return;
      }
      const next = shiftMonth(anchorDate, 1);
      setAnchorDate(next);
      setSelectedDate(next);
    }
  };

  const openDayDetail = (date: DateOnly) => {
    router.push({ pathname: '/day/[date]', params: { date } });
  };

  const canGoPrev =
    mode === 'week' ? navigationBounds.canGoPrevWeek : navigationBounds.canGoPrevMonth;
  const canGoNext =
    mode === 'week' ? navigationBounds.canGoNextWeek : navigationBounds.canGoNextMonth;
  const atEdge = !canGoPrev || !canGoNext;
  const periodLabel =
    mode === 'week'
      ? formatWeekRangeLabel(weekRange.start, weekRange.end)
      : formatMonthYearLabel(anchorDate);
  const prevLabel =
    mode === 'week' ? es.calendar.prevWeek : es.calendar.prevMonth;
  const nextLabel =
    mode === 'week' ? es.calendar.nextWeek : es.calendar.nextMonth;

  if (occurrencesQuery.isLoading && !occurrencesQuery.data) {
    return (
      <Screen>
        <LoadingState message={es.calendar.loading} />
      </Screen>
    );
  }

  if (occurrencesQuery.isError && !occurrencesQuery.data) {
    return (
      <Screen>
        <ErrorState
          title={es.calendar.errorTitle}
          message={getErrorDisplayMessage(occurrencesQuery.error)}
          onRetry={() => {
            void occurrencesQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      onRefresh={() => {
        void handleRefresh();
      }}
      refreshing={isRefreshing}
      contentContainerStyle={styles.screenContent}
    >
      <View style={styles.container}>
        <ScreenHeader title={es.calendar.title} />
        <SegmentedControl options={MODE_OPTIONS} value={mode} onChange={setMode} />

        {occurrencesQuery.isError ? (
          <Banner tone="error" message={getErrorDisplayMessage(occurrencesQuery.error)} />
        ) : null}

        <View style={styles.periodHeader}>
          <IconButton
            icon="chevron-back"
            accessibilityLabel={prevLabel}
            onPress={handlePrev}
            disabled={!canGoPrev}
          />
          <AppText variant="label" style={styles.periodLabel} align="center">
            {periodLabel}
          </AppText>
          <IconButton
            icon="chevron-forward"
            accessibilityLabel={nextLabel}
            onPress={handleNext}
            disabled={!canGoNext}
          />
        </View>

        {atEdge ? (
          <AppText variant="caption" color={colors.textTertiary} align="center">
            {es.calendar.windowEdgeNote}
          </AppText>
        ) : null}

        {mode === 'week' ? (
          <View style={styles.weekSection}>
            <View style={styles.weekStrip}>
              {weekDays.map((date, index) => {
                const summary = summaries.get(date);
                const isSelected = date === selectedDate;
                const isToday = date === businessDate;
                const hasOwnTasks = Boolean(
                  userId && summary?.memberIds.includes(userId),
                );
                const dayNumber = Number(date.slice(8, 10));
                return (
                  <Pressable
                    key={date}
                    onPress={() => setSelectedDate(date)}
                    accessibilityRole="button"
                    accessibilityLabel={getDayCellAccessibilityLabel(
                      date,
                      summary,
                      isSelected,
                      hasOwnTasks,
                    )}
                    accessibilityState={{ selected: isSelected }}
                    style={({ pressed }) => [
                      styles.weekDayCell,
                      isToday ? styles.todayCell : null,
                      isSelected ? styles.selectedCell : null,
                      pressed ? styles.cellPressed : null,
                    ]}
                  >
                    <AppText variant="caption" color={colors.textTertiary}>
                      {es.calendar.weekdaysShort[index]}
                    </AppText>
                    <AppText
                      variant="body"
                      color={isSelected ? colors.primary : colors.textPrimary}
                      style={styles.dayNumber}
                    >
                      {dayNumber}
                    </AppText>
                    <DayDots summary={summary} hasOwnTasks={hasOwnTasks} />
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.dayDetailHeader}>
              <SectionHeader
                title={es.calendar.dayDetailTitle}
                subtitle={formatLongDateWithYear(selectedDate)}
              />
              <Button
                title={es.calendar.viewDayDetail}
                variant="ghost"
                size="small"
                icon="arrow-forward-outline"
                onPress={() => openDayDetail(selectedDate)}
              />
            </View>

            {selectedDayOccurrences.length === 0 ? (
              <Card>
                <EmptyState
                  icon="calendar-clear-outline"
                  title={es.calendar.dayEmptyTitle}
                  description={es.calendar.dayEmptyDescription}
                />
              </Card>
            ) : (
              <CalendarDayAgenda
                occurrences={selectedDayOccurrences}
                businessDate={businessDate}
                currentUserId={userId}
              />
            )}
          </View>
        ) : (
          <View style={styles.monthSection}>
            <View style={styles.monthGrid}>
              <View style={styles.weekdayRow}>
                {es.calendar.weekdaysShort.map((weekday) => (
                  <AppText
                    key={weekday}
                    variant="caption"
                    color={colors.textTertiary}
                    align="center"
                    style={styles.weekdayCell}
                  >
                    {weekday}
                  </AppText>
                ))}
              </View>
              {Array.from({ length: 6 }, (_, weekIndex) =>
                monthGroups.slice(weekIndex * 7, weekIndex * 7 + 7),
              ).map((week) => (
                <View key={week[0]?.cell.date ?? String(week)} style={styles.weekRow}>
                  {week.map(({ cell, group }) => {
                    const summary = summaries.get(cell.date);
                    const isToday = cell.date === businessDate;
                    const isSelectable = isWithinGenerationWindow(cell.date, businessDate);
                    const hasOwnTasks = Boolean(
                      userId && summary?.memberIds.includes(userId),
                    );
                    const dayNumber = Number(cell.date.slice(8, 10));
                    return (
                      <Pressable
                        key={cell.date}
                        onPress={() => {
                          setSelectedDate(cell.date);
                          openDayDetail(cell.date);
                        }}
                        disabled={!isSelectable}
                        accessibilityRole="button"
                        accessibilityLabel={getDayCellAccessibilityLabel(
                          cell.date,
                          summary,
                          false,
                          hasOwnTasks,
                        )}
                        accessibilityState={{ disabled: !isSelectable }}
                        style={({ pressed }) => [
                          styles.monthDayCell,
                          cell.date === selectedDate ? styles.selectedCell : null,
                          isToday ? styles.todayCell : null,
                          pressed && isSelectable ? styles.cellPressed : null,
                          !isSelectable ? styles.disabledCell : null,
                        ]}
                      >
                        <AppText
                          variant="caption"
                          color={
                            cell.isCurrentMonth
                              ? colors.textPrimary
                              : colors.textTertiary
                          }
                          style={styles.dayNumber}
                        >
                          {dayNumber}
                        </AppText>
                        <DayDots summary={summary} hasOwnTasks={hasOwnTasks} />
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            <DayLegend />

            {occurrences.length === 0 ? (
              <Card>
                <EmptyState
                  icon="calendar-clear-outline"
                  title={es.calendar.periodEmptyTitle}
                  description={es.calendar.periodEmptyDescription}
                />
              </Card>
            ) : null}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingBottom: spacing.xxxl,
  },
  container: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  periodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  periodLabel: {
    flex: 1,
  },
  weekSection: {
    gap: spacing.lg,
  },
  weekStrip: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  weekDayCell: {
    flex: 1,
    minHeight: spacing.giant,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radii.card,
    borderWidth: borderWidths.thin,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  monthSection: {
    gap: spacing.md,
  },
  monthGrid: {
    gap: spacing.xs,
  },
  weekdayRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  weekdayCell: {
    flex: 1,
  },
  weekRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  monthDayCell: {
    flex: 1,
    minHeight: spacing.huge,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: borderWidths.thin,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  todayCell: {
    borderColor: colors.primary,
    borderWidth: borderWidths.thick,
  },
  selectedCell: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary,
  },
  cellPressed: {
    backgroundColor: colors.surfacePressed,
  },
  disabledCell: {
    opacity: 0.4,
  },
  dayNumber: {
    fontWeight: fontWeights.semibold,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
    minHeight: fontSizes.xs,
  },
  dot: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radii.full,
  },
  moreText: {
    fontSize: fontSizes.xs,
  },
  dayDetailHeader: {
    gap: spacing.xs,
  },
  legendCard: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  legendItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
