import {
  HOUSEHOLD_NAME_MAX_LENGTH,
  INVITE_CODE_LENGTH,
  isValidInviteCode,
  normalizeHouseholdName,
  normalizeInviteCode,
  validateHouseholdName,
} from '@/features/household/lib/invite-code';

describe('invite code helpers', () => {
  it('normalizes spaces and case', () => {
    expect(normalizeInviteCode('  abcd 2345 ')).toBe('ABCD2345');
    expect(normalizeInviteCode('a b c d e f g h')).toBe('ABCDEFGH');
  });

  it('validates length and allowed alphabet', () => {
    expect(INVITE_CODE_LENGTH).toBe(8);
    expect(isValidInviteCode('abcd 2345')).toBe(true);
    expect(isValidInviteCode('ABCD2345')).toBe(true);
    expect(isValidInviteCode('ABCD234')).toBe(false);
    expect(isValidInviteCode('ABCD23456')).toBe(false);
    expect(isValidInviteCode('ABCDO234')).toBe(false);
    expect(isValidInviteCode('ABCD1234')).toBe(false);
  });
});

describe('household name helpers', () => {
  it('trims the household name', () => {
    expect(normalizeHouseholdName('  Casa Gómez  ')).toBe('Casa Gómez');
  });

  it('validates required and maximum length', () => {
    expect(HOUSEHOLD_NAME_MAX_LENGTH).toBe(50);
    expect(validateHouseholdName('   ')).toBe('required');
    expect(validateHouseholdName('Casa')).toBeNull();
    expect(validateHouseholdName('a'.repeat(50))).toBeNull();
    expect(validateHouseholdName('a'.repeat(51))).toBe('too_long');
  });
});
