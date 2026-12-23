import { es, formatMessage } from '@/i18n/es';
import type { AppError } from '@/types/error.types';
import type { BackendErrorCode, MessageParams } from '@/types/i18n.types';

const CODE_PATTERN = /^[A-Z][A-Z0-9_]{2,}$/;
const KNOWN_CODES = new Set<string>(Object.keys(es.errors.codes));
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function extractCode(...candidates: (string | undefined)[]): string | undefined {
  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }
    const normalized = candidate.trim().split(':')[0]?.trim();
    if (normalized && CODE_PATTERN.test(normalized)) {
      return normalized;
    }
  }
  return undefined;
}

function isNetworkFailure(error: unknown): boolean {
  if (!isRecord(error)) {
    return false;
  }
  const message = readString(error, 'message')?.toLowerCase() ?? '';
  return (
    message.includes('network request failed') ||
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('timeout') ||
    error.name === 'AbortError'
  );
}

export function normalizeError(error: unknown): AppError {
  if (error instanceof Error && isNetworkFailure(error)) {
    return { code: 'NETWORK_ERROR', message: es.errors.network };
  }

  if (isRecord(error)) {
    const message = readString(error, 'message');
    const details = readString(error, 'details') ?? readString(error, 'hint');

    if (isNetworkFailure(error)) {
      return { code: 'NETWORK_ERROR', message: es.errors.network, details };
    }

    const code = extractCode(message, details, readString(error, 'hint'));
    if (code) {
      return { code, message: getErrorMessage(code), details };
    }

    if (message) {
      return { code: 'UNKNOWN_ERROR', message: es.errors.generic, details: message };
    }
  }

  if (typeof error === 'string' && error.trim().length > 0) {
    const code = extractCode(error);
    if (code) {
      return { code, message: getErrorMessage(code) };
    }
    return { code: 'UNKNOWN_ERROR', message: es.errors.generic };
  }

  return { code: 'UNKNOWN_ERROR', message: es.errors.generic };
}

export function parseConflictDates(details?: string | null): string[] {
  if (!details) {
    return [];
  }

  return details
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter((part) => DATE_ONLY_PATTERN.test(part));
}

export function getErrorMessage(
  codeOrError: string | AppError | unknown,
  params: MessageParams = {},
): string {
  const code =
    typeof codeOrError === 'string'
      ? codeOrError
      : isRecord(codeOrError) && typeof codeOrError.code === 'string'
        ? codeOrError.code
        : normalizeError(codeOrError).code;

  if (code === 'NETWORK_ERROR') {
    return es.errors.network;
  }

  if (KNOWN_CODES.has(code)) {
    const template = es.errors.codes[code as BackendErrorCode];
    return formatMessage(template, params);
  }

  return es.errors.generic;
}

export function getErrorDetails(error: unknown): string | undefined {
  if (isRecord(error) && typeof error.details === 'string') {
    return error.details;
  }
  if (isRecord(error) && typeof error.hint === 'string') {
    return error.hint;
  }
  return undefined;
}

function getMessageForCode(code: string, details?: string): string {
  if (code === 'NETWORK_ERROR') {
    return es.errors.network;
  }
  if (code === 'UNKNOWN_ERROR') {
    return es.errors.generic;
  }

  const params: MessageParams = {};
  if (code === 'CONFLICT_DATES') {
    const dates = parseConflictDates(details);
    if (dates.length > 0) {
      params.dates = dates.join(', ');
    }
  }
  if (code === 'EXPULSION_CONFLICT' && details) {
    params.details = details;
  }
  return getErrorMessage(code, params);
}

export function getErrorDisplayMessage(error: unknown): string {
  if (isRecord(error) && typeof error.code === 'string') {
    const details =
      typeof error.details === 'string'
        ? error.details
        : typeof error.hint === 'string'
          ? error.hint
          : undefined;
    if (KNOWN_CODES.has(error.code) || error.code === 'NETWORK_ERROR' || error.code === 'UNKNOWN_ERROR') {
      return getMessageForCode(error.code, details);
    }
  }

  const normalized = normalizeError(error);
  return getMessageForCode(normalized.code, normalized.details);
}
