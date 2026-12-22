import { RequireAdmin } from '@/components/require-admin';
import { TasksScreen } from '@/features/tasks/components/tasks-screen';

export default function AdminTasksRoute() {
  return (
    <RequireAdmin>
      <TasksScreen />
    </RequireAdmin>
  );
}
