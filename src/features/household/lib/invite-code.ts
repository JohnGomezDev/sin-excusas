import type { HouseholdNameValidationError } from '@/types/household.types';

export const INVITE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 8;
export const HOUSEHOLD_NAME_MAX_LENGTH = 50;

const INVITE_CODE_PATTERN = new RegExp(`^[${INVITE_CODE_ALPHABET}]{${INVITE_CODE_LENGTH}}$`);

export function normalizeInviteCode(input: string): string {
  return input.replace(/\s+/g, '').toUpperCase();
}

export function isValidInviteCode(input: string): boolean {
  return INVITE_CODE_PATTERN.test(normalizeInviteCode(input));
}

export function normalizeHouseholdName(input: string): string {
  return input.trim();
}

export function validateHouseholdName(input: string): HouseholdNameValidationError | null {
  const normalized = normalizeHouseholdName(input);
  if (normalized.length === 0) {
    return 'required';
  }
  if (normalized.length > HOUSEHOLD_NAME_MAX_LENGTH) {
    return 'too_long';
  }
  return null;
}
