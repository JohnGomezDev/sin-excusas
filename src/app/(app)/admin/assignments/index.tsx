import { RequireAdmin } from '@/components/require-admin';
import { AssignmentsScreen } from '@/features/assignments/components/assignments-screen';

export default function AdminAssignmentsRoute() {
  return (
    <RequireAdmin>
      <AssignmentsScreen />
    </RequireAdmin>
  );
}
