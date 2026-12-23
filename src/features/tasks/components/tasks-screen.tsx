import { useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
import { showConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  colors,
  fontWeights,
  iconSizes,
  layout,
  spacing,
} from '@/constants/theme';
import { TaskFormModal } from '@/features/tasks/components/task-form-modal';
import { useCreateTask } from '@/features/tasks/hooks/use-create-task';
import { useDeleteTask } from '@/features/tasks/hooks/use-delete-task';
import { useRenameTask } from '@/features/tasks/hooks/use-rename-task';
import { useTasks } from '@/features/tasks/hooks/use-tasks';
import { es, formatMessage, formatPlural } from '@/i18n/es';
import { getErrorDisplayMessage } from '@/lib/errors';
import type { Task } from '@/types/task.types';

type FormState =
  | { visible: false }
  | { visible: true; mode: 'create' }
  | { visible: true; mode: 'rename'; task: Task };

export function TasksScreen() {
  const router = useRouter();
  const tasksQuery = useTasks();
  const createTask = useCreateTask();
  const renameTask = useRenameTask();
  const deleteTask = useDeleteTask();

  const [formState, setFormState] = useState<FormState>({ visible: false });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isConfirmingRef = useRef(false);

  const tasks = tasksQuery.data ?? [];

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await tasksQuery.refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDeletePress = async (task: Task) => {
    if (isConfirmingRef.current || deletingId) {
      return;
    }
    isConfirmingRef.current = true;
    try {
      const confirmed = await showConfirmDialog({
        title: es.tasks.deleteConfirmTitle,
        message: formatMessage(es.tasks.deleteConfirmMessage, { task: task.name }),
        confirmLabel: es.tasks.deleteConfirm,
        destructive: true,
      });
      if (!confirmed) {
        return;
      }
      setSuccessMessage(null);
      setErrorMessage(null);
      setDeletingId(task.id);
      try {
        await deleteTask.mutateAsync(task.id);
        setSuccessMessage(es.tasks.deletedSuccess);
      } catch (error) {
        setErrorMessage(getErrorDisplayMessage(error));
      } finally {
        setDeletingId(null);
      }
    } finally {
      isConfirmingRef.current = false;
    }
  };

  if (tasksQuery.isLoading && !tasksQuery.data) {
    return (
      <Screen>
        <LoadingState message={es.tasks.loading} />
      </Screen>
    );
  }

  if (tasksQuery.isError && !tasksQuery.data) {
    return (
      <Screen>
        <ErrorState
          title={es.tasks.errorTitle}
          message={getErrorDisplayMessage(tasksQuery.error)}
          onRetry={() => {
            void tasksQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <View style={styles.headerWrapper}>
        <ScreenHeader
          title={es.tasks.title}
          subtitle={es.tasks.subtitle}
          onBack={() => router.back()}
        />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              void handleRefresh();
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.container}>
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

          <Button
            title={es.tasks.newTask}
            icon="add-outline"
            onPress={() => setFormState({ visible: true, mode: 'create' })}
          />

          {tasks.length === 0 ? (
            <Card>
              <EmptyState
                icon="list-outline"
                title={es.tasks.emptyTitle}
                description={es.tasks.emptyDescription}
                action={
                  <Button
                    title={es.tasks.createFirst}
                    icon="add-outline"
                    onPress={() => setFormState({ visible: true, mode: 'create' })}
                  />
                }
              />
            </Card>
          ) : (
            <View style={styles.list}>
              {tasks.map((task) => {
                const isDeleting = deletingId === task.id;
                const usageLabel =
                  task.ruleCount === 0
                    ? es.tasks.noRules
                    : formatPlural(
                        task.ruleCount,
                        es.tasks.ruleCountSingular,
                        es.tasks.ruleCountPlural,
                      );
                return (
                  <Card key={task.id} style={styles.taskCard}>
                    <View style={styles.taskInfo}>
                      <Ionicons
                        name="checkbox-outline"
                        size={iconSizes.lg}
                        color={colors.primary}
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                      />
                      <View style={styles.taskText}>
                        <AppText variant="body" style={styles.taskName}>
                          {task.name}
                        </AppText>
                        <AppText variant="caption" color={colors.textSecondary}>
                          {usageLabel}
                        </AppText>
                      </View>
                    </View>
                    <View style={styles.taskActions}>
                      {isDeleting ? (
                        <ActivityIndicator
                          size="small"
                          color={colors.primary}
                          accessibilityLabel={es.tasks.deleting}
                        />
                      ) : (
                        <>
                          <IconButton
                            icon="pencil-outline"
                            accessibilityLabel={formatMessage(es.tasks.renameA11y, {
                              task: task.name,
                            })}
                            onPress={() =>
                              setFormState({ visible: true, mode: 'rename', task })
                            }
                          />
                          <IconButton
                            icon="trash-outline"
                            accessibilityLabel={formatMessage(es.tasks.deleteA11y, {
                              task: task.name,
                            })}
                            onPress={() => {
                              void handleDeletePress(task);
                            }}
                            disabled={deletingId !== null}
                          />
                        </>
                      )}
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          {tasksQuery.isRefetching && !isRefreshing ? (
            <LoadingState message={es.common.loading} fullScreen={false} />
          ) : null}
        </View>
      </ScrollView>

      {formState.visible ? (
        <TaskFormModal
          key={`${formState.mode}-${formState.mode === 'rename' ? formState.task.id : 'new'}`}
          visible
          mode={formState.mode}
          initialName={formState.mode === 'rename' ? formState.task.name : ''}
          onClose={() => setFormState({ visible: false })}
          onSubmit={async (name) => {
            setSuccessMessage(null);
            setErrorMessage(null);
            if (formState.mode === 'rename') {
              await renameTask.mutateAsync({ taskId: formState.task.id, name });
              setSuccessMessage(es.tasks.renamedSuccess);
            } else {
              await createTask.mutateAsync(name);
              setSuccessMessage(es.tasks.createdSuccess);
            }
            void handleRefresh();
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerWrapper: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: layout.screenPadding,
    paddingBottom: spacing.md,
  },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
  container: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  list: {
    gap: spacing.sm,
  },
  taskCard: {
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  taskInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  taskText: {
    flex: 1,
    gap: spacing.xs,
  },
  taskName: {
    fontWeight: fontWeights.semibold,
  },
  taskActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
