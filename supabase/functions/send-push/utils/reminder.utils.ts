import type { NotificationContent } from "../types/notification.types.ts";

export function buildReminderBody(taskNames: string[], maxLength = 240): string {
  const prefix = "Hoy te toca: ";
  const names = taskNames.map((name) => name.trim()).filter((name) => name.length > 0);
  if (names.length === 0) return "Hoy no tienes tareas pendientes.";

  const full = `${prefix}${names.join(", ")}`;
  if (full.length <= maxLength) return full;

  const selected: string[] = [];
  for (let i = 0; i < names.length; i += 1) {
    const remaining = names.length - i - 1;
    const suffix = remaining > 0 ? ` y ${remaining} más` : "";
    const candidate = `${prefix}${[...selected, names[i]].join(", ")}${suffix}`;
    if (candidate.length <= maxLength) {
      selected.push(names[i]);
    } else {
      break;
    }
  }

  const remaining = names.length - selected.length;
  if (selected.length === 0) {
    const available = Math.max(1, maxLength - prefix.length - 1);
    const first = names[0].length > available
      ? `${names[0].slice(0, available)}…`
      : names[0];
    return `${prefix}${first}`;
  }

  return `${prefix}${selected.join(", ")} y ${remaining} más`;
}

export function buildReminderNotification(
  taskNames: string[],
  businessDate: string,
): NotificationContent {
  return {
    title: "Tus tareas de hoy",
    body: buildReminderBody(taskNames),
    data: {
      type: "daily_reminder",
      businessDate,
    },
  };
}
