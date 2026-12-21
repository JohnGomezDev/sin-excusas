import type { Database, Tables } from './database';

export type Profile = Tables<'profiles'>;
export type Household = Tables<'households'>;
export type HouseholdMember = Tables<'household_members'>;
export type MemberRole = 'admin' | 'member';
type MyHouseholdRow = Database['public']['Functions']['get_my_household']['Returns'][number];
export type MyHousehold = Omit<MyHouseholdRow, 'invite_code' | 'role'> & {
  invite_code: string | null;
  role: MemberRole;
  member_count: number;
};

export type HouseholdMemberWithProfile = {
  membership: HouseholdMember;
  profile: Profile;
};

export type HouseholdMembership = {
  householdId: string;
  role: MemberRole;
};

export type HouseholdStatus = 'loading' | 'no-household' | 'in-household' | 'error';

export type HouseholdContextValue = {
  status: HouseholdStatus;
  household: MyHousehold | null;
  membership: HouseholdMembership | null;
  role: MemberRole | null;
  isAdmin: boolean;
  errorMessage: string | null;
  refresh: () => Promise<void>;
};

export type HouseholdNameValidationError = 'required' | 'too_long';
