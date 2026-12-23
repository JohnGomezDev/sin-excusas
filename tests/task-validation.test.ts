import {
  TASK_NAME_MAX_LENGTH,
  normalizeTaskName,
  validateTaskName,
} from '@/features/tasks/lib/task-validation';

describe('task validation helpers', () => {
  it('trims names', () => {
    expect(normalizeTaskName('  Cena  ')).toBe('Cena');
  });

  it('validates required and maximum length', () => {
    expect(TASK_NAME_MAX_LENGTH).toBe(50);
    expect(validateTaskName('   ')).toBe('required');
    expect(validateTaskName('Cena')).toBeNull();
    expect(validateTaskName('a'.repeat(50))).toBeNull();
    expect(validateTaskName('a'.repeat(51))).toBe('too_long');
  });
});
