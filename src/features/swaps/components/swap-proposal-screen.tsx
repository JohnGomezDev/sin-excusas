import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FormError } from '@/components/ui/form-error';
import { LoadingState } from '@/components/ui/loading-state';
import { OptionRow } from '@/components/ui/option-row';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SectionHeader } from '@/components/ui/section-header';
import { colors, layout, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useMembers } from '@/features/members/hooks/use-members';
import { useOccurrenceDetail } from '@/features/occurrences/hooks/use-occurrence-detail';
import { useProposeSwap } from '@/features/swaps/hooks/use-swap-mutations';
import { useSwapCandidates } from '@/features/swaps/hooks/use-swap-candidates';
import { formatSwapLongDate } from '@/features/swaps/utils/swap-copy.utils';
import { useBusinessDate } from '@/hooks/use-business-date';
import { es, formatMessage } from '@/i18n/es';
import { getErrorDisplayMessage } from '@/lib/errors';
import { getProfileDisplayName } from '@/utils/profile.utils';
import type { OccurrenceDetail } from '@/features/occurrences/types/occurrence.types';

type SwapProposalScreenProps = {
  occurrenceId: string | null;
};

type WizardStep = 1 | 2 | 3;

type SwapProposalWizardProps = {
  occurrence: OccurrenceDetail;
};

function SwapProposalWizard({ occurrence }: SwapProposalWizardProps) {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const membersQuery = useMembers();
  const proposeMutation = useProposeSwap();

  const [step, setStep] = useState<WizardStep>(1);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const candidatesQuery = useSwapCandidates(occurrence.id, selectedMemberId);

  const otherMembers = useMemo(() => {
    const members = membersQuery.data ?? [];
    return members
      .filter((member) => member.user_id !== userId)
      .map((member) => ({
        id: member.user_id,
        name: getProfileDisplayName(member) || es.settings.nameFallback,
        avatarUrl: member.avatar_url,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [membersQuery.data, userId]);

  const selectedMember = otherMembers.find((member) => member.id === selectedMemberId) ?? null;
  const candidates = useMemo(
    () =>
      [...(candidatesQuery.data ?? [])].sort((a, b) =>
        a.occurrence_date.localeCompare(b.occurrence_date),
      ),
    [candidatesQuery.data],
  );
  const selectedCandidate =
    candidates.find((candidate) => candidate.id === selectedCandidateId) ?? null;

  const handleSubmit = async () => {
    if (isSubmittingRef.current || !selectedCandidate) {
      return;
    }
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setServerError(null);
    try {
      const requestId = await proposeMutation.mutateAsync({
        myOccurrenceId: occurrence.id,
        targetOccurrenceId: selectedCandidate.id,
      });
      router.replace({
        pathname: '/swaps/[id]',
        params: { id: requestId, created: '1' },
      });
    } catch (error) {
      setServerError(getErrorDisplayMessage(error));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <ScreenHeader title={es.swaps.wizard.title} onBack={() => router.back()} />
        <AppText variant="caption" color={colors.textTertiary}>
          {formatMessage(es.swaps.wizard.stepLabel, { current: step, total: 3 })}
        </AppText>

        {step === 1 ? (
          <View style={styles.section}>
            <SectionHeader title={es.swaps.wizard.step1Title} />
            <Card style={styles.card}>
              <AppText variant="subtitle">{occurrence.task.name}</AppText>
              <AppText variant="body" color={colors.textSecondary}>
                {formatMessage(es.swaps.wizard.step1Description, {
                  task: occurrence.task.name,
                  date: formatSwapLongDate(occurrence.occurrence_date),
                })}
              </AppText>
            </Card>
            <Button
              title={es.swaps.wizard.next}
              icon="arrow-forward-outline"
              onPress={() => setStep(2)}
            />
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.section}>
            <SectionHeader title={es.swaps.wizard.step2Title} />

            {membersQuery.isLoading && !membersQuery.data ? (
              <LoadingState message={es.common.loading} fullScreen={false} />
            ) : membersQuery.isError && !membersQuery.data ? (
              <View style={styles.errorBlock}>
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
            ) : otherMembers.length === 0 ? (
              <Card>
                <AppText variant="body" color={colors.textSecondary}>
                  {es.swaps.wizard.noOtherMembers}
                </AppText>
              </Card>
            ) : (
              <>
                <View style={styles.fieldGroup}>
                  <AppText variant="label">{es.swaps.wizard.memberLabel}</AppText>
                  <View style={styles.options}>
                    {otherMembers.map((member) => (
                      <OptionRow
                        key={member.id}
                        label={member.name}
                        selected={selectedMemberId === member.id}
                        onPress={() => {
                          setSelectedMemberId(member.id);
                          setSelectedCandidateId(null);
                          setServerError(null);
                        }}
                        left={
                          <Avatar
                            uri={member.avatarUrl}
                            name={member.name}
                            size={spacing.xxxl}
                          />
                        }
                      />
                    ))}
                  </View>
                </View>

                {selectedMemberId ? (
                  <View style={styles.fieldGroup}>
                    <AppText variant="label">
                      {formatMessage(es.swaps.wizard.occurrenceLabel, {
                        name: selectedMember?.name ?? '',
                      })}
                    </AppText>
                    {candidatesQuery.isLoading ? (
                      <LoadingState
                        message={es.swaps.wizard.loadingCandidates}
                        fullScreen={false}
                      />
                    ) : candidatesQuery.isError ? (
                      <View style={styles.errorBlock}>
                        <Banner
                          tone="error"
                          message={es.swaps.wizard.candidatesError}
                        />
                        <Button
                          title={es.common.retry}
                          variant="secondary"
                          size="small"
                          onPress={() => {
                            void candidatesQuery.refetch();
                          }}
                        />
                      </View>
                    ) : candidates.length === 0 ? (
                      <Card>
                        <EmptyState
                          icon="swap-horizontal-outline"
                          title={es.swaps.wizard.noCandidatesTitle}
                          description={formatMessage(
                            es.swaps.wizard.noCandidatesDescription,
                            {
                              name: selectedMember?.name ?? '',
                              task: occurrence.task.name,
                            },
                          )}
                        />
                      </Card>
                    ) : (
                      <View style={styles.options}>
                        {candidates.map((candidate) => (
                          <OptionRow
                            key={candidate.id}
                            label={formatSwapLongDate(candidate.occurrence_date)}
                            selected={selectedCandidateId === candidate.id}
                            onPress={() => {
                              setSelectedCandidateId(candidate.id);
                              setServerError(null);
                            }}
                          />
                        ))}
                      </View>
                    )}
                  </View>
                ) : null}
              </>
            )}

            <View style={styles.actions}>
              <Button
                title={es.swaps.wizard.back}
                variant="secondary"
                onPress={() => setStep(1)}
                style={styles.actionButton}
              />
              <Button
                title={es.swaps.wizard.next}
                onPress={() => setStep(3)}
                disabled={!selectedCandidate}
                style={styles.actionButton}
              />
            </View>
          </View>
        ) : null}

        {step === 3 && selectedCandidate && selectedMember ? (
          <View style={styles.section}>
            <SectionHeader title={es.swaps.wizard.step3Title} />
            <Card style={styles.card}>
              <AppText variant="body">
                {formatMessage(es.swaps.wizard.previewOwn, {
                  task: occurrence.task.name,
                  date: formatSwapLongDate(selectedCandidate.occurrence_date),
                })}
              </AppText>
              <AppText variant="body">
                {formatMessage(es.swaps.wizard.previewOther, {
                  name: selectedMember.name,
                  task: occurrence.task.name,
                  date: formatSwapLongDate(occurrence.occurrence_date),
                })}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {es.swaps.wizard.step3Explanation}
              </AppText>
            </Card>
            <FormError message={serverError} />
            <View style={styles.actions}>
              <Button
                title={es.swaps.wizard.back}
                variant="secondary"
                onPress={() => setStep(2)}
                disabled={isSubmitting}
                style={styles.actionButton}
              />
              <Button
                title={
                  isSubmitting
                    ? es.swaps.wizard.submitting
                    : es.swaps.wizard.submit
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
        ) : null}
      </View>
    </Screen>
  );
}

export function SwapProposalScreen({ occurrenceId }: SwapProposalScreenProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { businessDate } = useBusinessDate();
  const occurrenceQuery = useOccurrenceDetail(occurrenceId);
  const occurrence = occurrenceQuery.data ?? null;

  const isValidOccurrence =
    occurrence !== null &&
    occurrence.assignee_id === user?.id &&
    occurrence.status === 'pending' &&
    occurrence.occurrence_date >= businessDate;

  if (occurrenceId && occurrenceQuery.isLoading && !occurrenceQuery.data) {
    return (
      <Screen>
        <LoadingState message={es.swaps.wizard.loadingOccurrence} />
      </Screen>
    );
  }

  if (occurrenceId && occurrenceQuery.isError && !occurrenceQuery.data) {
    return (
      <Screen>
        <ErrorState
          title={es.swaps.wizard.occurrenceErrorTitle}
          message={getErrorDisplayMessage(occurrenceQuery.error)}
          onRetry={() => {
            void occurrenceQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  if (!occurrenceId || !isValidOccurrence || !occurrence) {
    return (
      <Screen scroll contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <ScreenHeader title={es.swaps.wizard.title} onBack={() => router.back()} />
          <Card>
            <EmptyState
              icon="swap-horizontal-outline"
              title={es.swaps.wizard.invalidOccurrenceTitle}
              description={es.swaps.wizard.invalidOccurrenceDescription}
              action={
                <Button
                  title={es.swaps.wizard.backToToday}
                  variant="secondary"
                  onPress={() => router.replace('/today')}
                />
              }
            />
          </Card>
        </View>
      </Screen>
    );
  }

  return <SwapProposalWizard occurrence={occurrence} />;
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
    gap: spacing.md,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  fieldGroup: {
    gap: spacing.xs,
  },
  options: {
    gap: spacing.xs,
  },
  errorBlock: {
    gap: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});
