import { useLocalSearchParams } from 'expo-router';
import { RequireAdmin } from '@/components/require-admin';
import { AssignmentFormScreen } from '@/features/assignments/components/assignment-form-screen';

export default function AdminAssignmentEditRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  return (
    <RequireAdmin>
      <AssignmentFormScreen assignmentId={rawId ?? ''} />
    </RequireAdmin>
  );
}
