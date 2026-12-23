import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/app-text';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { IconButton } from '@/components/ui/icon-button';
import {
  borderWidths,
  colors,
  iconSizes,
  layout,
  radii,
  spacing,
} from '@/constants/theme';
import {
  addMonths,
  buildMonthGrid,
  formatLongDateWithYear,
  formatMonthYearLabel,
  getBusinessDate,
  startOfMonth,
} from '@/lib/dates';
import { es, formatMessage } from '@/i18n/es';
import type { DateOnly } from '@/types/date.types';

type DatePickerFieldProps = {
  label: string;
  value: DateOnly | null;
  onChange: (date: DateOnly) => void;
  minDate?: DateOnly;
  maxDate?: DateOnly;
  helperText?: string;
  error?: string | null;
  placeholder?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
};

function chunkWeeks(dates: DateOnly[]): DateOnly[][] {
  const weeks: DateOnly[][] = [];
  for (let index = 0; index < dates.length; index += 7) {
    weeks.push(dates.slice(index, index + 7));
  }
  return weeks;
}

export function DatePickerField({
  label,
  value,
  onChange,
  minDate,
  maxDate,
  helperText,
  error,
  placeholder,
  disabled = false,
  accessibilityLabel,
}: DatePickerFieldProps) {
  const today = getBusinessDate();
  const baseDate = value ?? minDate ?? today;
  const [visible, setVisible] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(startOfMonth(baseDate));

  const navMinMonth = useMemo(() => {
    if (minDate) {
      return startOfMonth(minDate);
    }
    return startOfMonth(addMonths(baseDate, -12));
  }, [baseDate, minDate]);

  const navMaxMonth = useMemo(() => {
    if (maxDate) {
      return startOfMonth(maxDate);
    }
    return startOfMonth(addMonths(baseDate, 12));
  }, [baseDate, maxDate]);

  const canGoPrev = visibleMonth > navMinMonth;
  const canGoNext = visibleMonth < navMaxMonth;

  const weeks = useMemo(() => {
    const grid = buildMonthGrid(visibleMonth);
    return chunkWeeks(grid.map((cell) => cell.date));
  }, [visibleMonth]);

  const displayValue = value
    ? formatLongDateWithYear(value)
    : placeholder ?? es.common.datePicker.selectDate;

  const openPicker = () => {
    setVisibleMonth(startOfMonth(baseDate));
    setVisible(true);
  };

  const handleSelect = (date: DateOnly) => {
    onChange(date);
    setVisible(false);
  };

  return (
    <View style={styles.container}>
      <AppText variant="label" color={colors.textPrimary}>
        {label}
      </AppText>
      <Pressable
        onPress={openPicker}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={
          accessibilityLabel ?? formatMessage(es.common.datePicker.fieldA11y, { label, value: displayValue })
        }
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.field,
          pressed && !disabled ? styles.fieldPressed : null,
          error ? styles.fieldError : null,
          disabled ? styles.fieldDisabled : null,
        ]}
      >
        <AppText
          variant="body"
          color={value ? colors.textPrimary : colors.placeholder}
          numberOfLines={1}
          style={styles.fieldText}
        >
          {displayValue}
        </AppText>
        <Ionicons
          name="calendar-outline"
          size={iconSizes.lg}
          color={colors.textSecondary}
          style={styles.fieldIcon}
        />
      </Pressable>
      {error ? (
        <AppText variant="caption" color={colors.danger} accessibilityRole="alert">
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color={colors.textTertiary}>
          {helperText}
        </AppText>
      ) : null}

      <ModalSheet
        visible={visible}
        title={es.common.datePicker.title}
        onClose={() => setVisible(false)}
      >
        <View style={styles.monthHeader}>
          <IconButton
            icon="chevron-back"
            accessibilityLabel={es.common.datePicker.prevMonth}
            onPress={() => setVisibleMonth((current) => addMonths(current, -1))}
            disabled={!canGoPrev}
          />
          <AppText variant="label" style={styles.monthLabel} align="center">
            {formatMonthYearLabel(visibleMonth)}
          </AppText>
          <IconButton
            icon="chevron-forward"
            accessibilityLabel={es.common.datePicker.nextMonth}
            onPress={() => setVisibleMonth((current) => addMonths(current, 1))}
            disabled={!canGoNext}
          />
        </View>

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

        <View style={styles.grid}>
          {weeks.map((week) => (
            <View key={week[0]} style={styles.weekRow}>
              {week.map((date) => {
                const isSelected = date === value;
                const isToday = date === today;
                const isDisabled =
                  Boolean(minDate && date < minDate) || Boolean(maxDate && date > maxDate);
                const formattedDate = formatLongDateWithYear(date);
                const dayNumber = Number(date.slice(8, 10));
                const dayLabel = isSelected
                  ? formatMessage(es.common.datePicker.selectedDayA11y, { date: formattedDate })
                  : isDisabled
                    ? formatMessage(es.common.datePicker.disabledDayA11y, { date: formattedDate })
                    : formattedDate;

                return (
                  <Pressable
                    key={date}
                    onPress={() => handleSelect(date)}
                    disabled={isDisabled}
                    accessibilityRole="button"
                    accessibilityLabel={dayLabel}
                    accessibilityState={{ disabled: isDisabled, selected: isSelected }}
                    style={({ pressed }) => [
                      styles.dayCell,
                      isToday && !isSelected ? styles.dayToday : null,
                      isSelected ? styles.daySelected : null,
                      pressed && !isDisabled && !isSelected ? styles.dayPressed : null,
                    ]}
                  >
                    <AppText
                      variant="body"
                      color={
                        isDisabled
                          ? colors.textDisabled
                          : isSelected
                            ? colors.onPrimary
                            : colors.textPrimary
                      }
                    >
                      {dayNumber}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.inputMinHeight,
    borderWidth: borderWidths.thin,
    borderColor: colors.inputBorder,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
  },
  fieldPressed: {
    backgroundColor: colors.surfacePressed,
  },
  fieldError: {
    borderColor: colors.danger,
    backgroundColor: colors.inputErrorBackground,
  },
  fieldDisabled: {
    backgroundColor: colors.surfaceVariant,
    opacity: 0.6,
  },
  fieldText: {
    flex: 1,
  },
  fieldIcon: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  monthLabel: {
    flex: 1,
  },
  weekdayRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  weekdayCell: {
    flex: 1,
  },
  grid: {
    gap: spacing.xs,
  },
  weekRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  dayCell: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    borderWidth: borderWidths.thin,
    borderColor: colors.transparent,
  },
  dayToday: {
    borderColor: colors.primary,
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayPressed: {
    backgroundColor: colors.primaryContainer,
  },
});
