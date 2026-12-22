import { RequireAdmin } from '@/components/require-admin';
import { HouseholdAdminScreen } from '@/features/members/components/household-admin-screen';

export default function AdminHouseholdRoute() {
  return (
    <RequireAdmin>
      <HouseholdAdminScreen />
    </RequireAdmin>
  );
}
