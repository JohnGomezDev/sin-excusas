import type { TaskNameValidationError } from '@/features/tasks/types/task.types';

export const TASK_NAME_MAX_LENGTH = 50;

export function normalizeTaskName(name: string): string {
  return name.trim();
}

export function validateTaskName(name: string): TaskNameValidationError | null {
  const normalized = normalizeTaskName(name);
  if (normalized.length === 0) {
    return 'required';
  }
  if (normalized.length > TASK_NAME_MAX_LENGTH) {
    return 'too_long';
  }
  return null;
}
