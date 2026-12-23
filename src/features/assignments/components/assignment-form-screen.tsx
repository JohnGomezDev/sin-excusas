import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DatePickerField } from '@/components/ui/date-picker-field';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FormError } from '@/components/ui/form-error';
import { LoadingState } from '@/components/ui/loading-state';
import { OptionRow } from '@/components/ui/option-row';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import {
  borderWidths,
  colors,
  layout,
  radii,
  spacing,
} from '@/constants/theme';
import { useAssignments } from '@/features/assignments/hooks/use-assignments';
import {
  useCreateOneOffAssignment,
  useCreateRecurringAssignment,
  useUpdateAssignment,
} from '@/features/assignments/hooks/use-assignment-mutations';
import {
  getWeekdayOption,
  getWeekdayOptions,
  validateAssignmentForm,
} from '@/features/assignments/lib/assignment-form';
import { getAssignmentErrorMessage } from '@/features/assignments/utils/assignment-error.utils';
import { useMembers } from '@/features/members/hooks/use-members';
import { useTasks } from '@/features/tasks/hooks/use-tasks';
import { useBusinessDate } from '@/hooks/use-business-date';
import { es, formatMessage } from '@/i18n/es';
import {
  formatDayMonth,
  formatDayMonthWithYear,
  getGenerationWindow,
} from '@/lib/dates';
import { getErrorDisplayMessage } from '@/lib/errors';
import { getProfileDisplayName } from '@/utils/profile.utils';
import type { SegmentedOption } from '@/types/ui.types';
import type { DateOnly } from '@/types/date.types';
import type {
  AssignmentFormValidationErrors,
  AssignmentFormValidationIssue,
  AssignmentKind,
  AssignmentWithDetails,
} from '@/features/assignments/types/assignment.types';
import type { TaskWithUsage } from '@/features/tasks/types/task.types';
import type { MemberDetails } from '@/features/members/types/member.types';

type AssignmentFormScreenProps = {
  assignmentId?: string;
};

type AssignmentFormProps = {
  assignment?: AssignmentWithDetails;
  tasks: TaskWithUsage[];
  members: MemberDetails[];
  businessDate: DateOnly;
};

type FieldErrors = Partial<
  Record<'taskId' | 'assigneeId' | 'weekday' | 'startDate' | 'occurrenceDate', string>
>;

const KIND_OPTIONS: readonly SegmentedOption<AssignmentKind>[] = [
  { label: es.assignments.form.kindRecurring, value: 'recurring' },
  { label: es.assignments.form.kindOneOff, value: 'one_off' },
];

function mapValidationIssue(
  field: keyof FieldErrors,
  issue: AssignmentFormValidationIssue,
): string {
  if (issue === 'task_required') {
    return es.assignments.form.taskRequired;
  }
  if (issue === 'member_required') {
    return es.assignments.form.memberRequired;
  }
  if (issue === 'weekday_required') {
    return es.assignments.form.weekdayRequired;
  }
  if (issue === 'date_past') {
    return field === 'startDate'
      ? es.assignments.form.startDatePast
      : es.assignments.form.datePast;
  }
  if (issue === 'date_out_of_window') {
    return es.assignments.form.dateOutOfWindow;
  }
  return es.assignments.form.dateRequired;
}

function AssignmentForm({ assignment, tasks, members, businessDate }: AssignmentFormProps) {
  const router = useRouter();
  const createRecurring = useCreateRecurringAssignment();
  const createOneOff = useCreateOneOffAssignment();
  const updateAssignment = useUpdateAssignment();
  const weekdayOptions = useMemo(() => getWeekdayOptions(), []);

  const [taskId, setTaskId] = useState<string | null>(assignment?.task_id ?? null);
  const [assigneeId, setAssigneeId] = useState<string | null>(
    assignment?.assignee_id ?? null,
  );
  const [kind, setKind] = useState<AssignmentKind>(
    assignment?.kind === 'one_off' ? 'one_off' : 'recurring',
  );
  const [weekday, setWeekday] = useState<number | null>(assignment?.weekday ?? null);
  const [startDate, setStartDate] = useState<DateOnly | null>(
    assignment?.kind === 'recurring' ? assignment.start_date : businessDate,
  );
  const [occurrenceDate, setOccurrenceDate] = useState<DateOnly | null>(
    assignment?.kind === 'one_off' ? assignment.occurrence_date : businessDate,
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const clearError = (field: keyof FieldErrors) => {
    setErrors((previous) => {
      if (!previous[field]) {
        return previous;
      }
      const next = { ...previous };
      delete next[field];
      return next;
    });
    if (serverError) {
      setServerError(null);
    }
  };

  const selectedTask = tasks.find((task) => task.id === taskId);
  const selectedWeekday = weekday ? getWeekdayOption(weekday) : null;

  let previewText: string | null = null;
  if (selectedTask) {
    if (kind === 'recurring' && selectedWeekday && startDate) {
      previewText = formatMessage(es.assignments.form.recurringPreview, {
        task: selectedTask.name,
        phrase: selectedWeekday.phrase,
        date: formatDayMonth(startDate),
      });
    } else if (kind === 'one_off' && occurrenceDate) {
      previewText = formatMessage(es.assignments.form.oneOffPreview, {
        task: selectedTask.name,
        date: formatDayMonthWithYear(occurrenceDate),
      });
    }
  }

  const handleSubmit = async () => {
    if (isSubmittingRef.current) {
      return;
    }
    const values = {
      taskId,
      assigneeId,
      kind,
      weekday,
      startDate,
      occurrenceDate,
    };
    const validationErrors: AssignmentFormValidationErrors = validateAssignmentForm(values, {
      allowPastStartDate: Boolean(assignment && assignment.kind === 'recurring'),
      businessDate,
    });
    const mappedErrors: FieldErrors = {};
    (Object.keys(validationErrors) as (keyof FieldErrors)[]).forEach((field) => {
      const issue = validationErrors[field];
      if (issue) {
        mappedErrors[field] = mapValidationIssue(field, issue);
      }
    });
    if (Object.keys(mappedErrors).length > 0) {
      setErrors(mappedErrors);
      return;
    }
    if (!taskId || !assigneeId) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrors({});
    setServerError(null);
    try {
      if (assignment) {
        await updateAssignment.mutateAsync({
          assignmentId: assignment.id,
          taskId,
          assigneeId,
          kind,
          weekday: kind === 'recurring' ? weekday : null,
          startDate: kind === 'recurring' ? startDate : null,
          occurrenceDate: kind === 'one_off' ? occurrenceDate : null,
        });
      } else if (kind === 'recurring' && weekday && startDate) {
        await createRecurring.mutateAsync({
          taskId,
          assigneeId,
          weekday,
          startDate,
        });
      } else if (kind === 'one_off' && occurrenceDate) {
        await createOneOff.mutateAsync({
          taskId,
          assigneeId,
          occurrenceDate,
        });
      }
      router.back();
    } catch (error) {
      setServerError(getAssignmentErrorMessage(error));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <ScreenHeader
          title={assignment ? es.assignments.editTitle : es.assignments.newTitle}
          onBack={() => router.back()}
        />

        <FormError message={serverError} />

        {assignment ? (
          <AppText variant="caption" color={colors.textSecondary}>
            {es.assignments.form.editHelper}
          </AppText>
        ) : null}

        <View style={styles.fieldGroup}>
          <AppText variant="label">{es.assignments.form.taskLabel}</AppText>
          {errors.taskId ? (
            <AppText variant="caption" color={colors.danger} accessibilityRole="alert">
              {errors.taskId}
            </AppText>
          ) : null}
          <View style={styles.options}>
            {tasks.map((task) => (
              <OptionRow
                key={task.id}
                label={task.name}
                selected={taskId === task.id}
                onPress={() => {
                  setTaskId(task.id);
                  clearError('taskId');
                }}
                disabled={isSubmitting}
              />
            ))}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <AppText variant="label">{es.assignments.form.memberLabel}</AppText>
          {errors.assigneeId ? (
            <AppText variant="caption" color={colors.danger} accessibilityRole="alert">
              {errors.assigneeId}
            </AppText>
          ) : null}
          <View style={styles.options}>
            {members.map((member) => {
              const displayName =
                getProfileDisplayName(member) || es.settings.nameFallback;
              return (
                <OptionRow
                  key={member.user_id}
                  label={displayName}
                  selected={assigneeId === member.user_id}
                  onPress={() => {
                    setAssigneeId(member.user_id);
                    clearError('assigneeId');
                  }}
                  disabled={isSubmitting}
                  left={
                    <Avatar
                      uri={member.avatar_url}
                      name={displayName}
                      size={spacing.xxxl}
                    />
                  }
                />
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <AppText variant="label">{es.assignments.form.kindLabel}</AppText>
          <SegmentedControl
            options={KIND_OPTIONS}
            value={kind}
            onChange={(nextKind) => {
              setKind(nextKind);
              setErrors({});
              if (serverError) {
                setServerError(null);
              }
            }}
            disabled={Boolean(assignment)}
          />
        </View>

        {kind === 'recurring' ? (
          <>
            <View style={styles.fieldGroup}>
              <AppText variant="label">{es.assignments.form.weekdayLabel}</AppText>
              {errors.weekday ? (
                <AppText variant="caption" color={colors.danger} accessibilityRole="alert">
                  {errors.weekday}
                </AppText>
              ) : null}
              <View style={styles.weekdayGrid}>
                {weekdayOptions.map((option) => {
                  const isSelected = weekday === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => {
                        setWeekday(option.value);
                        clearError('weekday');
                      }}
                      disabled={isSubmitting}
                      accessibilityRole="radio"
                      accessibilityLabel={option.label}
                      accessibilityState={{ checked: isSelected, disabled: isSubmitting }}
                      style={({ pressed }) => [
                        styles.weekdayOption,
                        isSelected ? styles.weekdayOptionSelected : null,
                        pressed ? styles.weekdayOptionPressed : null,
                      ]}
                    >
                      <AppText
                        variant="caption"
                        color={isSelected ? colors.primary : colors.textPrimary}
                      >
                        {option.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <DatePickerField
              label={es.assignments.form.startDateLabel}
              value={startDate}
              onChange={(date) => {
                setStartDate(date);
                clearError('startDate');
              }}
              minDate={assignment ? undefined : businessDate}
              maxDate={getGenerationWindow(businessDate).end}
              error={errors.startDate}
              disabled={isSubmitting}
            />
          </>
        ) : (
          <DatePickerField
            label={es.assignments.form.dateLabel}
            value={occurrenceDate}
            onChange={(date) => {
              setOccurrenceDate(date);
              clearError('occurrenceDate');
            }}
            minDate={businessDate}
            maxDate={getGenerationWindow(businessDate).end}
            error={errors.occurrenceDate}
            disabled={isSubmitting}
          />
        )}

        {previewText ? (
          <Card style={styles.previewCard}>
            <AppText variant="label" color={colors.textSecondary}>
              {es.assignments.form.previewLabel}
            </AppText>
            <AppText variant="body">{previewText}</AppText>
          </Card>
        ) : null}

        <View style={styles.actions}>
          <Button
            title={es.assignments.cancel}
            variant="secondary"
            onPress={() => router.back()}
            disabled={isSubmitting}
            style={styles.actionButton}
          />
          <Button
            title={
              isSubmitting
                ? es.assignments.form.submitting
                : assignment
                  ? es.assignments.form.submitEdit
                  : es.assignments.form.submitCreate
            }
            loading={isSubmitting}
            disabled={isSubmitting}
            onPress={() => {
              void handleSubmit();
            }}
            style={styles.actionButton}
          />
        </View>
      </View>
    </Screen>
  );
}

export function AssignmentFormScreen({ assignmentId }: AssignmentFormScreenProps) {
  const router = useRouter();
  const { businessDate } = useBusinessDate();
  const assignmentsQuery = useAssignments();
  const tasksQuery = useTasks();
  const membersQuery = useMembers();
  const isEdit = Boolean(assignmentId);

  const tasks = tasksQuery.data ?? [];
  const members = membersQuery.data ?? [];
  const assignment = assignmentId
    ? (assignmentsQuery.data ?? []).find((item) => item.id === assignmentId)
    : undefined;

  const isLoading =
    (tasksQuery.isLoading && !tasksQuery.data) ||
    (membersQuery.isLoading && !membersQuery.data) ||
    (isEdit && assignmentsQuery.isLoading && !assignmentsQuery.data);

  const error =
    (tasksQuery.isError && !tasksQuery.data && tasksQuery.error) ||
    (membersQuery.isError && !membersQuery.data && membersQuery.error) ||
    (isEdit && assignmentsQuery.isError && !assignmentsQuery.data && assignmentsQuery.error);

  if (isLoading) {
    return (
      <Screen>
        <LoadingState message={es.common.loading} />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <ErrorState
          message={getErrorDisplayMessage(error)}
          onRetry={() => {
            void tasksQuery.refetch();
            void membersQuery.refetch();
            if (isEdit) {
              void assignmentsQuery.refetch();
            }
          }}
        />
      </Screen>
    );
  }

  if (tasks.length === 0) {
    return (
      <Screen scroll contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <ScreenHeader
            title={isEdit ? es.assignments.editTitle : es.assignments.newTitle}
            onBack={() => router.back()}
          />
          <Card>
            <EmptyState
              icon="list-outline"
              title={es.assignments.noTasksTitle}
              description={es.assignments.noTasksDescription}
              action={
                <Button
                  title={es.assignments.goToTasks}
                  icon="arrow-forward-outline"
                  onPress={() => router.push('/admin/tasks')}
                />
              }
            />
          </Card>
        </View>
      </Screen>
    );
  }

  if (isEdit && !assignment) {
    return (
      <Screen scroll contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <ScreenHeader
            title={es.assignments.editTitle}
            onBack={() => router.back()}
          />
          <Card>
            <EmptyState
              icon="alert-circle-outline"
              title={es.assignments.notFoundTitle}
              description={es.assignments.notFoundDescription}
              action={
                <Button
                  title={es.common.back}
                  variant="secondary"
                  onPress={() => router.back()}
                />
              }
            />
          </Card>
        </View>
      </Screen>
    );
  }

  return (
    <AssignmentForm
      key={assignment?.id ?? 'new'}
      assignment={assignment}
      tasks={tasks}
      members={members}
      businessDate={businessDate}
    />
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
  fieldGroup: {
    gap: spacing.xs,
  },
  options: {
    gap: spacing.xs,
  },
  weekdayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  weekdayOption: {
    minHeight: layout.minTouchTarget,
    minWidth: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.button,
    borderWidth: borderWidths.thin,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  weekdayOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryContainer,
  },
  weekdayOptionPressed: {
    backgroundColor: colors.surfacePressed,
  },
  previewCard: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});
