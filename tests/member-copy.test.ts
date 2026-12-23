import {
  buildInviteShareMessage,
  formatExpulsionConflictDetails,
  formatReminderHour,
  getMemberErrorMessage,
  getReminderHourOptions,
  getRoleLabel,
} from '@/features/members/utils/member-copy.utils';

describe('member presentation helpers', () => {
  it('formats reminder hours in 12-hour Spanish format', () => {
    expect(formatReminderHour(0)).toBe('12:00 a. m.');
    expect(formatReminderHour(7)).toBe('7:00 a. m.');
    expect(formatReminderHour(12)).toBe('12:00 m.');
    expect(formatReminderHour(15)).toBe('3:00 p. m.');
    expect(formatReminderHour(20)).toBe('8:00 p. m.');
    expect(formatReminderHour(24)).toBe('—');
  });

  it('lists all 24 reminder hour options', () => {
    const options = getReminderHourOptions();
    expect(options).toHaveLength(24);
    expect(options[0]).toEqual({ hour: 0, label: '12:00 a. m.' });
    expect(options[23]).toEqual({ hour: 23, label: '11:00 p. m.' });
  });

  it('maps roles to Spanish labels', () => {
    expect(getRoleLabel('admin')).toBe('Administrador');
    expect(getRoleLabel('member')).toBe('Integrante');
    expect(getRoleLabel('other')).toBe('Integrante');
  });

  it('formats expulsion conflict task/date details in Spanish', () => {
    expect(
      formatExpulsionConflictDetails('Regar (2026-12-26), Aseo (2027-01-02)'),
    ).toBe('Regar (26 dic 2026), Aseo (2 ene 2027)');
    const message = getMemberErrorMessage({
      message: 'EXPULSION_CONFLICT',
      details: 'Regar (2026-12-26)',
      code: 'P0001',
    });
    expect(message).toContain('Regar (26 dic 2026)');
  });

  it('builds the invite share message', () => {
    expect(buildInviteShareMessage('ABCD2345')).toBe(
      'Únete a nuestro hogar en Sin Excusas con el código ABCD2345.',
    );
  });
});
