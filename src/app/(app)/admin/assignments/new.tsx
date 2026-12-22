import { RequireAdmin } from '@/components/require-admin';
import { AssignmentFormScreen } from '@/features/assignments/components/assignment-form-screen';

export default function AdminAssignmentNewRoute() {
  return (
    <RequireAdmin>
      <AssignmentFormScreen />
    </RequireAdmin>
  );
}
