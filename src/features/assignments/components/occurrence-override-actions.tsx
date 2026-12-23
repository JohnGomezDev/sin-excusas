import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { LoadingState } from '@/components/ui/loading-state';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { OptionRow } from '@/components/ui/option-row';
import { showConfirmDialog } from '@/components/ui/confirm-dialog';
import { useMembers } from '@/features/members/hooks/use-members';
import {
  useDeleteOccurrence,
  useReassignOccurrence,
} from '@/features/assignments/hooks/use-assignment-mutations';
import { getAssignmentErrorMessage } from '@/features/assignments/utils/assignment-error.utils';
import { es, formatMessage } from '@/i18n/es';
import { getErrorDisplayMessage } from '@/lib/errors';
import { getProfileDisplayName } from '@/utils/profile.utils';
import { colors, spacing } from '@/constants/theme';
import type { DateOnly } from '@/types/date.types';

type OccurrenceForActions = {
  id: string;
  occurrence_date: DateOnly;
  assignee_id: string;
  task: { name: string };
};

type OccurrenceOverrideActionsProps = {
  occurrence: OccurrenceForActions;
  assigneeName: string;
  onFeedback: (message: string, tone: 'success' | 'error') => void;
};

export function OccurrenceOverrideActions({
  occurrence,
  assigneeName,
  onFeedback,
}: OccurrenceOverrideActionsProps) {
  const membersQuery = useMembers();
  const members = membersQuery.data ?? [];
  const reassignMutation = useReassignOccurrence();
  const deleteMutation = useDeleteOccurrence();

  const [isReassignOpen, setIsReassignOpen] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const isConfirmingRef = useRef(false);

  const reassignableMembers = members.filter(
    (member) => member.user_id !== occurrence.assignee_id,
  );

  const openReassign = () => {
    setSelectedMemberId(null);
    setModalError(null);
    setIsReassignOpen(true);
  };

  const handleReassign = async () => {
    if (isSubmitting) {
      return;
    }
    if (!selectedMemberId) {
      setModalError(es.assignments.form.memberRequired);
      return;
    }
    setIsSubmitting(true);
    setModalError(null);
    try {
      await reassignMutation.mutateAsync({
        occurrenceId: occurrence.id,
        newAssigneeId: selectedMemberId,
      });
      setIsReassignOpen(false);
      onFeedback(es.assignments.override.reassignSuccess, 'success');
    } catch (error) {
      setModalError(getAssignmentErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (isConfirmingRef.current || isDeleting) {
      return;
    }
    isConfirmingRef.current = true;
    try {
      const confirmed = await showConfirmDialog({
        title: es.assignments.override.deleteConfirmTitle,
        message: es.assignments.override.deleteConfirmMessage,
        confirmLabel: es.assignments.override.deleteConfirm,
        destructive: true,
      });
      if (!confirmed) {
        return;
      }
      setIsDeleting(true);
      try {
        await deleteMutation.mutateAsync(occurrence.id);
        onFeedback(es.assignments.override.deleteSuccess, 'success');
      } catch (error) {
        onFeedback(getAssignmentErrorMessage(error), 'error');
      } finally {
        setIsDeleting(false);
      }
    } finally {
      isConfirmingRef.current = false;
    }
  };

  return (
    <View style={styles.container}>
      <Button
        title={es.assignments.override.reassign}
        variant="secondary"
        size="small"
        icon="person-add-outline"
        accessibilityLabel={formatMessage(es.assignments.override.reassignA11y, {
          task: occurrence.task.name,
          name: assigneeName,
        })}
        onPress={openReassign}
        disabled={isDeleting}
      />
      <Button
        title={es.assignments.override.delete}
        variant="destructive"
        size="small"
        icon="trash-outline"
        loading={isDeleting}
        accessibilityLabel={formatMessage(es.assignments.override.deleteA11y, {
          task: occurrence.task.name,
          name: assigneeName,
        })}
        onPress={() => {
          void handleDelete();
        }}
        disabled={isDeleting}
      />

      <ModalSheet
        visible={isReassignOpen}
        title={es.assignments.override.reassignTitle}
        onClose={() => {
          if (!isSubmitting) {
            setIsReassignOpen(false);
          }
        }}
      >
        <AppText variant="body" color={colors.textSecondary}>
          {es.assignments.override.reassignDescription}
        </AppText>
        <FormError message={modalError} />
        <AppText variant="label">{es.assignments.override.newAssigneeLabel}</AppText>
        {membersQuery.isLoading && !membersQuery.data ? (
          <LoadingState message={es.common.loading} fullScreen={false} />
        ) : membersQuery.isError && !membersQuery.data ? (
          <View style={styles.feedbackError}>
            <Banner
              tone="error"
              message={getErrorDisplayMessage(membersQuery.error)}
            />
            <Button
              title={es.common.retry}
              variant="secondary"
              size="small"
              onPress={() => {
                void membersQuery.refetch();
              }}
            />
          </View>
        ) : reassignableMembers.length === 0 ? (
          <AppText variant="body" color={colors.textSecondary}>
            {es.assignments.override.noMembers}
          </AppText>
        ) : (
          <View style={styles.membersList}>
            {reassignableMembers.map((member) => {
              const displayName =
                getProfileDisplayName(member) || es.settings.nameFallback;
              return (
                <OptionRow
                  key={member.user_id}
                  label={displayName}
                  selected={selectedMemberId === member.user_id}
                  onPress={() => {
                    setSelectedMemberId(member.user_id);
                    if (modalError) {
                      setModalError(null);
                    }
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
        )}
        <View style={styles.modalActions}>
          <Button
            title={es.common.cancel}
            variant="secondary"
            onPress={() => setIsReassignOpen(false)}
            disabled={isSubmitting}
            style={styles.modalAction}
          />
          <Button
            title={
              isSubmitting
                ? es.assignments.override.reassigning
                : es.assignments.override.reassignConfirm
            }
            loading={isSubmitting}
            disabled={isSubmitting}
            onPress={() => {
              void handleReassign();
            }}
            style={styles.modalAction}
          />
        </View>
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  membersList: {
    gap: spacing.sm,
  },
  feedbackError: {
    gap: spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  modalAction: {
    flex: 1,
  },
});
