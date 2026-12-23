import type { es } from '@/i18n/es';

export type MessageParams = Record<string, string | number>;

export type BackendErrorCode = keyof typeof es.errors.codes;
