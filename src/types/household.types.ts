import type { Tables } from './database';

export type Profile = Tables<'profiles'>;
export type Household = Tables<'households'>;
export type HouseholdMember = Tables<'household_members'>;
export type MemberRole = HouseholdMember['role'];
