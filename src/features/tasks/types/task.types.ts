import type { Task } from '@/types/task.types';

export type TaskWithUsage = Task & {
  ruleCount: number;
};

export type TaskNameValidationError = 'required' | 'too_long';
