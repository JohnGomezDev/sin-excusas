import { RequireAdmin } from '@/components/require-admin';
import { AdminHubScreen } from '@/features/settings/components/admin-hub-screen';

export default function AdminRoute() {
  return (
    <RequireAdmin>
      <AdminHubScreen />
    </RequireAdmin>
  );
}
