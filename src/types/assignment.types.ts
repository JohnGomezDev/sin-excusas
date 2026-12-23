import type { Tables } from './database';

export type Assignment = Tables<'assignments'>;
export type AssignmentKind = Assignment['kind'];
