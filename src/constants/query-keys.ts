const householdRoot = 'household';

export const queryKeys = {
  auth: {
    session: () => ['auth', 'session'] as const,
  },
  household: {
    root: [householdRoot] as const,
    mine: (userId: string | null) => [householdRoot, 'context', userId] as const,
    scope: (householdId: string) => [householdRoot, householdId] as const,
    members: (householdId: string) => [householdRoot, householdId, 'members'] as const,
  },
  profile: {
    me: (userId: string | null) => ['profile', userId] as const,
  },
  tasks: {
    all: (householdId: string) => [householdRoot, householdId, 'tasks'] as const,
    list: (householdId: string) => [...queryKeys.tasks.all(householdId), 'list'] as const,
    detail: (householdId: string, taskId: string) =>
      [...queryKeys.tasks.all(householdId), 'detail', taskId] as const,
  },
  assignments: {
    all: (householdId: string) => [householdRoot, householdId, 'assignments'] as const,
    list: (householdId: string) => [...queryKeys.assignments.all(householdId), 'list'] as const,
    detail: (householdId: string, assignmentId: string) =>
      [...queryKeys.assignments.all(householdId), 'detail', assignmentId] as const,
  },
  occurrences: {
    all: (householdId: string) => [householdRoot, householdId, 'occurrences'] as const,
    byRange: (householdId: string, from: string, to: string) =>
      [...queryKeys.occurrences.all(householdId), 'range', from, to] as const,
    byDay: (householdId: string, date: string) =>
      [...queryKeys.occurrences.all(householdId), 'day', date] as const,
    byId: (householdId: string, occurrenceId: string) =>
      [...queryKeys.occurrences.all(householdId), 'detail', occurrenceId] as const,
    mine: (householdId: string, userId: string, from?: string, to?: string) =>
      [...queryKeys.occurrences.all(householdId), 'mine', userId, from ?? null, to ?? null] as const,
    swapCandidates: (householdId: string, occurrenceId: string, targetUserId: string) =>
      [
        ...queryKeys.occurrences.all(householdId),
        'swap-candidates',
        occurrenceId,
        targetUserId,
      ] as const,
  },
  swapRequests: {
    all: (householdId: string) => [householdRoot, householdId, 'swap-requests'] as const,
    inbox: (householdId: string, userId: string) =>
      [...queryKeys.swapRequests.all(householdId), 'inbox', userId] as const,
    sent: (householdId: string, userId: string) =>
      [...queryKeys.swapRequests.all(householdId), 'sent', userId] as const,
    detail: (householdId: string, requestId: string) =>
      [...queryKeys.swapRequests.all(householdId), 'detail', requestId] as const,
  },
  compliance: {
    all: (householdId: string) => [householdRoot, householdId, 'compliance'] as const,
    byRange: (householdId: string, from: string, to: string) =>
      [...queryKeys.compliance.all(householdId), from, to] as const,
  },
  history: {
    all: (householdId: string) => [householdRoot, householdId, 'history'] as const,
    byRange: (householdId: string, from: string, to: string) =>
      [...queryKeys.history.all(householdId), from, to] as const,
  },
  notifications: {
    permission: () => ['notifications', 'permission'] as const,
    registration: (userId: string | null) => ['notifications', 'registration', userId] as const,
  },
  pushTokens: {
    all: (userId: string | null) => ['push-tokens', userId] as const,
    list: (userId: string) => ['push-tokens', userId, 'list'] as const,
  },
} as const;
