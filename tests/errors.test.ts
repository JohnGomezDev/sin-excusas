import {
  getErrorDisplayMessage,
  getErrorMessage,
  normalizeError,
  parseConflictDates,
} from '@/lib/errors';
import { es } from '@/i18n/es';

describe('error mapping', () => {
  it('maps known backend codes to Spanish copy', () => {
    expect(getErrorMessage('NOT_ADMIN')).toBe(es.errors.codes.NOT_ADMIN);
    expect(getErrorMessage('NOT_TODAY')).toBe(es.errors.codes.NOT_TODAY);
    expect(getErrorMessage('SWAP_IN_PROGRESS')).toBe(es.errors.codes.SWAP_IN_PROGRESS);
  });

  it('normalizes a PostgREST RPC error with message and details', () => {
    const normalized = normalizeError({
      message: 'CONFLICT_DATES',
      details: '2026-01-01,2026-01-02',
      hint: '',
      code: 'P0001',
    });

    expect(normalized.code).toBe('CONFLICT_DATES');
    expect(normalized.details).toBe('2026-01-01,2026-01-02');
    expect(parseConflictDates(normalized.details)).toEqual(['2026-01-01', '2026-01-02']);
  });

  it('includes conflict dates in the display message', () => {
    const message = getErrorDisplayMessage({
      code: 'CONFLICT_DATES',
      details: '2026-01-01,2026-01-02',
    });
    expect(message).toContain('2026-01-01, 2026-01-02');
  });

  it('uses the network message for network failures', () => {
    const normalized = normalizeError(new TypeError('Network request failed'));
    expect(normalized.code).toBe('NETWORK_ERROR');
    expect(normalized.message).toBe(es.errors.network);
    expect(getErrorDisplayMessage(new TypeError('Network request failed'))).toBe(es.errors.network);
  });

  it('falls back to generic copy for unknown codes and errors', () => {
    expect(getErrorMessage('SOMETHING_UNKNOWN')).toBe(es.errors.generic);
    expect(getErrorMessage(new Error('boom'))).toBe(es.errors.generic);
    expect(getErrorDisplayMessage({ code: 'UNKNOWN_ERROR' })).toBe(es.errors.generic);
  });
});
