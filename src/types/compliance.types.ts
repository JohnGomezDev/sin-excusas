import type { Database } from './database';

export type ComplianceMetric =
  Database['public']['Functions']['get_household_compliance']['Returns'][number];
