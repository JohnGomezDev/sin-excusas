import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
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
import { showConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  colors,
  fontWeights,
  layout,
  spacing,
} from '@/constants/theme';
import { useDeleteAssignment } from '@/features/assignments/hooks/use-assignment-mutations';
import { useAssignments } from '@/features/assignments/hooks/use-assignments';
import { formatAssignmentSchedule } from '@/features/assignments/utils/assignment-copy.utils';
import { getAssignmentErrorMessage } from '@/features/assignments/utils/assignment-error.utils';
import { useTasks } from '@/features/tasks/hooks/use-tasks';
import { es, formatMessage } from '@/i18n/es';
import { getErrorDisplayMessage } from '@/lib/errors';
import { getProfileDisplayName } from '@/utils/profile.utils';
import type { AssignmentWithDetails } from '@/features/assignments/types/assignment.types';

export function AssignmentsScreen() {
  const router = useRouter();
  const assignmentsQuery = useAssignments();
  const tasksQuery = useTasks();
  const deleteMutation = useDeleteAssignment();

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isConfirmingRef = useRef(false);

  const assignments = assignmentsQuery.data ?? [];
  const recurring = assignments.filter((assignment) => assignment.kind === 'recurring');
  const oneOff = assignments.filter((assignment) => assignment.kind !== 'recurring');
  const tasks = tasksQuery.data ?? [];
  const hasTasks = tasks.length > 0;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([assignmentsQuery.refetch(), tasksQuery.refetch()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDeletePress = async (assignment: AssignmentWithDetails) => {
    if (isConfirmingRef.current || deletingId) {
      return;
    }
    isConfirmingRef.current = true;
    try {
      const confirmed = await showConfirmDialog({
        title: es.assignments.deleteConfirmTitle,
        message: es.assignments.deleteConfirmMessage,
        confirmLabel: es.assignments.deleteConfirm,
        destructive: true,
      });
      if (!confirmed) {
        return;
      }
      setSuccessMessage(null);
      setErrorMessage(null);
      setDeletingId(assignment.id);
      try {
        await deleteMutation.mutateAsync(assignment.id);
        setSuccessMessage(es.assignments.deletedSuccess);
      } catch (error) {
        setErrorMessage(getAssignmentErrorMessage(error));
      } finally {
        setDeletingId(null);
      }
    } finally {
      isConfirmingRef.current = false;
    }
  };

  const renderAssignmentCard = (assignment: AssignmentWithDetails) => {
    const assigneeName =
      getProfileDisplayName(assignment.assignee) || es.settings.nameFallback;
    const isDeleting = deletingId === assignment.id;
    return (
      <Card key={assignment.id} style={styles.card}>
        <View style={styles.cardContent}>
          <Avatar
            uri={assignment.assignee.avatar_url}
            name={assigneeName}
            size={spacing.xxxl}
          />
          <View style={styles.cardText}>
            <AppText variant="body" style={styles.taskName}>
              {assignment.task.name}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {assigneeName}
            </AppText>
            <AppText variant="caption" color={colors.textTertiary}>
              {formatAssignmentSchedule(assignment)}
            </AppText>
          </View>
        </View>
        <View style={styles.cardActions}>
          {isDeleting ? (
            <ActivityIndicator
              size="small"
              color={colors.primary}
              accessibilityLabel={es.assignments.deleting}
            />
          ) : (
            <>
              <IconButton
                icon="pencil-outline"
                accessibilityLabel={formatMessage(es.assignments.editA11y, {
                  task: assignment.task.name,
                })}
                onPress={() =>
                  router.push({
                    pathname: '/admin/assignments/[id]',
                    params: { id: assignment.id },
                  })
                }
              />
              <IconButton
                icon="trash-outline"
                accessibilityLabel={formatMessage(es.assignments.deleteA11y, {
                  task: assignment.task.name,
                })}
                onPress={() => {
                  void handleDeletePress(assignment);
                }}
                disabled={deletingId !== null}
              />
            </>
          )}
        </View>
      </Card>
    );
  };

  if (assignmentsQuery.isLoading && !assignmentsQuery.data) {
    return (
      <Screen>
        <LoadingState message={es.assignments.loading} />
      </Screen>
    );
  }

  if (assignmentsQuery.isError && !assignmentsQuery.data) {
    return (
      <Screen>
        <ErrorState
          title={es.assignments.errorTitle}
          message={getErrorDisplayMessage(assignmentsQuery.error)}
          onRetry={() => {
            void assignmentsQuery.refetch();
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
        <ScreenHeader
          title={es.assignments.title}
          onBack={() => router.back()}
        />

        {successMessage ? (
          <Banner
            tone="success"
            message={successMessage}
            onDismiss={() => setSuccessMessage(null)}
          />
        ) : null}
        {errorMessage ? (
          <Banner
            tone="error"
            message={errorMessage}
            onDismiss={() => setErrorMessage(null)}
          />
        ) : null}

        {tasksQuery.isLoading && !tasksQuery.data ? (
          <LoadingState message={es.common.loading} fullScreen={false} />
        ) : tasksQuery.isError && !tasksQuery.data ? (
          <View style={styles.tasksError}>
            <Banner
              tone="error"
              message={getErrorDisplayMessage(tasksQuery.error)}
            />
            <Button
              title={es.common.retry}
              variant="secondary"
              size="small"
              onPress={() => {
                void tasksQuery.refetch();
              }}
            />
          </View>
        ) : !hasTasks ? (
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
        ) : (
          <Button
            title={es.assignments.newButton}
            icon="add-outline"
            onPress={() => router.push('/admin/assignments/new')}
          />
        )}

        {assignments.length === 0 ? (
          <Card>
            <EmptyState
              icon="calendar-outline"
              title={es.assignments.emptyTitle}
              description={es.assignments.emptyDescription}
            />
          </Card>
        ) : (
          <>
            <View style={styles.section}>
              <SectionHeader title={es.assignments.recurringSection} />
              {recurring.length === 0 ? (
                <Card>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {es.assignments.recurringEmpty}
                  </AppText>
                </Card>
              ) : (
                <View style={styles.list}>{recurring.map(renderAssignmentCard)}</View>
              )}
            </View>
            <View style={styles.section}>
              <SectionHeader title={es.assignments.oneOffSection} />
              {oneOff.length === 0 ? (
                <Card>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {es.assignments.oneOffEmpty}
                  </AppText>
                </Card>
              ) : (
                <View style={styles.list}>{oneOff.map(renderAssignmentCard)}</View>
              )}
            </View>
          </>
        )}

        {assignmentsQuery.isRefetching && !isRefreshing ? (
          <LoadingState message={es.common.loading} fullScreen={false} />
        ) : null}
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
  section: {
    gap: spacing.sm,
  },
  tasksError: {
    gap: spacing.sm,
  },
  list: {
    gap: spacing.sm,
  },
  card: {
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardText: {
    flex: 1,
    gap: spacing.xs,
  },
  taskName: {
    fontWeight: fontWeights.semibold,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
