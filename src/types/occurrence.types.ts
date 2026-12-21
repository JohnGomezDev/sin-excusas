import type { Tables } from './database';

export type Occurrence = Tables<'occurrences'>;
export type OccurrenceStatus = Occurrence['status'];
export type OccurrenceState = OccurrenceStatus | 'overdue';
