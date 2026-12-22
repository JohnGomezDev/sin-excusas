import {
  buildSwapDescription,
  formatRelativeCreatedAt,
  getSwapDatesForUser,
  getSwapExpiredReasonMessage,
  getSwapOtherProfile,
  getSwapParty,
  getSwapStatusPresentation,
} from '@/features/swaps/utils/swap-copy.utils';
import { es } from '@/i18n/es';
import type { SwapRequestWithDetails } from '@/features/swaps/types/swap.types';

const request: SwapRequestWithDetails = {
  id: 'req-1',
  household_id: 'h1',
  task_id: 't1',
  requested_by: 'user-a',
  target_user_id: 'user-b',
  requester_occurrence_id: 'occ-a',
  target_occurrence_id: 'occ-b',
  requester_date: '2026-12-21',
  target_date: '2026-12-24',
  status: 'pending',
  expired_reason: null,
  responded_at: null,
  resolved_by: null,
  created_at: '2026-12-21T12:00:00Z',
  task: { id: 't1', name: 'Cena' },
  requester: { id: 'user-a', full_name: 'Ana', avatar_url: null },
  target: { id: 'user-b', full_name: 'Beto', avatar_url: null },
};

describe('swap presentation helpers', () => {
  it('maps statuses to Spanish labels and tones', () => {
    expect(getSwapStatusPresentation('pending')).toMatchObject({
      label: es.common.status.pending,
      tone: 'pending',
    });
    expect(getSwapStatusPresentation('accepted')).toMatchObject({
      label: es.common.status.accepted,
      tone: 'success',
    });
    expect(getSwapStatusPresentation('rejected').tone).toBe('danger');
    expect(getSwapStatusPresentation('canceled').tone).toBe('canceled');
    expect(getSwapStatusPresentation('expired').tone).toBe('warning');
  });

  it('derives the party, the other member and the dates per user', () => {
    expect(getSwapParty(request, 'user-a')).toBe('requester');
    expect(getSwapParty(request, 'user-b')).toBe('target');
    expect(getSwapParty(request, 'user-c')).toBe('none');
    expect(getSwapOtherProfile(request, 'user-a').full_name).toBe('Beto');
    expect(getSwapOtherProfile(request, 'user-b').full_name).toBe('Ana');
    expect(getSwapDatesForUser(request, 'user-a')).toEqual({
      myDate: '2026-12-21',
      otherDate: '2026-12-24',
    });
    expect(getSwapDatesForUser(request, 'user-b')).toEqual({
      myDate: '2026-12-24',
      otherDate: '2026-12-21',
    });
  });

  it('builds the Spanish swap description', () => {
    expect(
      buildSwapDescription({
        taskName: 'Cena',
        myDate: '2026-12-21',
        otherDate: '2026-12-24',
        otherName: 'Beto',
      }),
    ).toBe(
      'Cena: tú haces el 24 de diciembre de 2026 y Beto hace el 21 de diciembre de 2026',
    );
  });

  it('explains expired reasons with a generic fallback', () => {
    expect(getSwapExpiredReasonMessage('OCCURRENCE_COMPLETED')).toBe(
      'Una de las tareas ya fue completada.',
    );
    expect(getSwapExpiredReasonMessage('UNKNOWN_REASON')).toBe(
      es.swaps.detail.expiredDescription,
    );
    expect(getSwapExpiredReasonMessage(null)).toBe(es.swaps.detail.expiredDescription);
  });

  it('formats relative creation times in Spanish', () => {
    const now = new Date('2026-12-21T12:00:00Z');
    expect(formatRelativeCreatedAt('2026-12-21T11:59:30Z', now)).toBe('hace un momento');
    expect(formatRelativeCreatedAt('2026-12-21T11:55:00Z', now)).toBe('hace 5 min');
    expect(formatRelativeCreatedAt('2026-12-21T10:00:00Z', now)).toBe('hace 2 h');
    expect(formatRelativeCreatedAt('2026-12-20T12:00:00Z', now)).toBe('hace 1 día');
    expect(formatRelativeCreatedAt('2026-12-19T12:00:00Z', now)).toBe('hace 2 días');
  });
});
