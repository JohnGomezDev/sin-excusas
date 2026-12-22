import { supabase } from '@/lib/supabase';
import type { Task } from '@/types/task.types';
import type { TaskWithUsage } from '@/features/tasks/types/task.types';

export async function fetchTasks(): Promise<TaskWithUsage[]> {
  const [tasksResult, assignmentsResult] = await Promise.all([
    supabase
      .from('tasks')
      .select('*')
      .eq('is_archived', false)
      .order('name', { ascending: true }),
    supabase.from('assignments').select('task_id'),
  ]);

  if (tasksResult.error) {
    throw tasksResult.error;
  }
  if (assignmentsResult.error) {
    throw assignmentsResult.error;
  }

  const counts = new Map<string, number>();
  for (const row of assignmentsResult.data ?? []) {
    counts.set(row.task_id, (counts.get(row.task_id) ?? 0) + 1);
  }

  return ((tasksResult.data ?? []) as Task[]).map((task) => ({
    ...task,
    ruleCount: counts.get(task.id) ?? 0,
  }));
}

export async function createTask(name: string): Promise<Task> {
  const { data, error } = await supabase.rpc('create_task', { p_name: name });
  if (error) {
    throw error;
  }
  return data;
}

export async function renameTask(taskId: string, name: string): Promise<Task> {
  const { data, error } = await supabase.rpc('rename_task', {
    p_task_id: taskId,
    p_name: name,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function deleteTask(taskId: string): Promise<void> {
  const { error } = await supabase.rpc('delete_task', { p_task_id: taskId });
  if (error) {
    throw error;
  }
}
