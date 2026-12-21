import type {
  NotificationContent,
  SwapNotificationInput,
} from "../types/notification.types.ts";
import { formatDateEs } from "./date.utils.ts";

export function buildSwapNotification(input: SwapNotificationInput): NotificationContent {
  const { event, taskName, requesterName, targetName, swapRequestId } = input;
  const requesterDate = formatDateEs(input.requesterDate);
  const targetDate = formatDateEs(input.targetDate);

  let title: string;
  let body: string;

  switch (event) {
    case "swap_requested":
      title = "Nueva solicitud de intercambio";
      body =
        `${requesterName} quiere intercambiar la ${taskName} del ${requesterDate} por la del ${targetDate}.`;
      break;
    case "swap_accepted":
      title = "Intercambio aceptado";
      body =
        `${targetName} aceptó el intercambio de ${taskName}. Ahora te toca el ${targetDate} y a ${targetName} le toca el ${requesterDate}.`;
      break;
    case "swap_rejected":
      title = "Intercambio rechazado";
      body =
        `${targetName} rechazó el intercambio de ${taskName} del ${requesterDate} por la del ${targetDate}.`;
      break;
    case "swap_canceled":
      title = "Intercambio cancelado";
      body =
        `${requesterName} canceló el intercambio de ${taskName} del ${requesterDate} por la del ${targetDate}.`;
      break;
    case "swap_expired":
      title = "Solicitud de intercambio expirada";
      body =
        `La solicitud de intercambio de ${taskName} del ${requesterDate} por la del ${targetDate} ya no está disponible.`;
      break;
  }

  return {
    title,
    body,
    data: {
      type: "swap",
      swapRequestId,
    },
  };
}
