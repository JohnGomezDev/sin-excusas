import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Divider } from '@/components/ui/divider';
import { OccurrenceStatusBadge } from '@/features/occurrences/components/occurrence-status-badge';
import { groupOccurrencesByMember } from '@/features/calendar/lib/calendar';
import { borderWidths, colors, fontWeights, spacing } from '@/constants/theme';
import { es, formatMessage } from '@/i18n/es';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';
import type { DateOnly } from '@/types/date.types';

type CalendarDayAgendaProps = {
  occurrences: HouseholdOccurrence[];
  businessDate: DateOnly;
  currentUserId: string | null;
  renderActions?: (occurrence: HouseholdOccurrence) => ReactNode;
};

export function CalendarDayAgenda({
  occurrences,
  businessDate,
  currentUserId,
  renderActions,
}: CalendarDayAgendaProps) {
  const groups = groupOccurrencesByMember(occurrences);

  return (
    <View style={styles.groups}>
      {groups.map((group) => {
        const isOwnGroup = group.memberId === currentUserId;
        return (
          <Card
            key={group.memberId}
            style={[styles.card, isOwnGroup ? styles.ownGroupCard : null]}
          >
            <View
              style={styles.memberHeader}
              accessibilityLabel={formatMessage(
                isOwnGroup
                  ? es.calendar.dayDetail.ownMemberGroupA11y
                  : es.calendar.dayDetail.memberGroupA11y,
                { name: group.memberName },
              )}
            >
              <Avatar uri={group.avatarUrl} name={group.memberName} size={spacing.xxxl} />
              <AppText variant="label" style={styles.memberName}>
                {group.memberName}
              </AppText>
              {isOwnGroup ? (
                <Badge
                  label={es.calendar.ownGroupLabel}
                  tone="pending"
                  icon="person-outline"
                />
              ) : null}
            </View>
            <Divider />
            <View style={styles.occurrenceList}>
              {group.occurrences.map((occurrence) => (
                <View key={occurrence.id} style={styles.occurrenceBlock}>
                  <View style={styles.occurrenceText}>
                    <View style={styles.taskRow}>
                      <AppText variant="body" style={styles.taskName}>
                        {occurrence.task.name}
                      </AppText>
                      {isOwnGroup ? (
                        <Badge label={es.calendar.ownTaskBadge} tone="pending" />
                      ) : null}
                    </View>
                    <OccurrenceStatusBadge
                      status={occurrence.status}
                      occurrenceDate={occurrence.occurrence_date}
                      businessDate={businessDate}
                      isFromSwap={occurrence.is_from_swap}
                    />
                  </View>
                  {renderActions ? (
                    <View style={styles.actions}>{renderActions(occurrence)}</View>
                  ) : null}
                </View>
              ))}
            </View>
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: {
    gap: spacing.md,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  ownGroupCard: {
    borderWidth: borderWidths.thick,
    borderColor: colors.primary,
    backgroundColor: colors.primaryContainer,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  memberName: {
    flex: 1,
  },
  occurrenceList: {
    gap: spacing.lg,
  },
  occurrenceBlock: {
    gap: spacing.sm,
  },
  occurrenceText: {
    gap: spacing.xs,
  },
  taskRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  taskName: {
    fontWeight: fontWeights.semibold,
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
