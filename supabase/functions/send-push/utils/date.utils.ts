import type { LocalDateParts } from "../types/date.types.ts";

export function getLocalParts(date: Date, timeZone: string): LocalDateParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  }

  let hour = Number(values.hour ?? "0");
  if (!Number.isFinite(hour)) hour = 0;
  if (hour === 24) hour = 0;

  return {
    businessDate: `${values.year}-${values.month}-${values.day}`,
    hour,
  };
}

export function formatDateEs(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day, 12));

  const formatter = new Intl.DateTimeFormat("es-CO", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const parts = formatter.formatToParts(date);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  }

  const weekday = (values.weekday ?? "").toLowerCase();
  const dayText = values.day ?? String(day);
  const monthText = (values.month ?? "").toLowerCase();
  return `${weekday} ${dayText} de ${monthText}`.trim();
}
