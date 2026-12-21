// Supabase Edge Function: send-push
//
// Modes:
//   { "mode": "reminder" } -> daily summary for households whose local hour
//                             equals their reminder_hour (called hourly by pg_cron)
//   { "mode": "swap", "event": "...", "swapRequestId": "..." }
//                         -> immediate swap notification (called from DB via pg_net)
//
// Authenticated with the x-push-secret header (shared secret PUSH_CRON_SECRET).

import { createClient } from "npm:@supabase/supabase-js@2";
import {
  EXPO_BATCH_SIZE,
  EXPO_PUSH_URL,
  INVALID_TOKEN_ERRORS,
  SWAP_EVENTS,
} from "./constants.ts";
import type {
  HouseholdRow,
  MembershipRow,
  OccurrenceRow,
  ProfileRow,
  PushTokenRow,
  SwapRequestRow,
  TaskRow,
} from "./types/database.types.ts";
import type { SupabaseClient } from "./types/client.types.ts";
import type { LocalDateParts } from "./types/date.types.ts";
import type {
  ExpoPushMessage,
  ExpoPushResult,
  ExpoTicket,
} from "./types/expo.types.ts";
import type {
  ErrorResult,
  NotificationChannelId,
  NotificationContent,
  ReminderRecipientGroup,
  ReminderRunResult,
  SwapEvent,
  SwapRunResult,
} from "./types/notification.types.ts";
import { chunk } from "./utils/array.utils.ts";
import { getLocalParts } from "./utils/date.utils.ts";
import { errorMessage, jsonResponse } from "./utils/http.utils.ts";
import { getProfileDisplayName } from "./utils/profile.utils.ts";
import { buildReminderNotification } from "./utils/reminder.utils.ts";
import { buildSwapNotification } from "./utils/swap.utils.ts";

async function sendExpoPush(
  supabase: SupabaseClient,
  tokens: PushTokenRow[],
  content: NotificationContent,
  channelId: NotificationChannelId,
): Promise<ExpoPushResult> {
  let sent = 0;
  let deactivated = 0;

  for (const tokenBatch of chunk(tokens, EXPO_BATCH_SIZE)) {
    const messages: ExpoPushMessage[] = tokenBatch.map((token) => ({
      to: token.expo_token,
      title: content.title,
      body: content.body,
      data: content.data,
      channelId,
      sound: "default",
    }));

    let response: Response;
    try {
      response = await fetch(EXPO_PUSH_URL, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(messages),
      });
    } catch (error) {
      console.error("Expo push request failed:", errorMessage(error));
      continue;
    }

    let parsed: unknown = null;
    try {
      parsed = await response.json();
    } catch {
      parsed = null;
    }

    if (!response.ok) {
      console.error(`Expo push HTTP ${response.status}`);
      continue;
    }

    const rawData =
      typeof parsed === "object" && parsed !== null && "data" in parsed
        ? (parsed as { data?: unknown }).data
        : null;

    const tickets: ExpoTicket[] = Array.isArray(rawData)
      ? (rawData as ExpoTicket[])
      : rawData && typeof rawData === "object"
      ? [rawData as ExpoTicket]
      : [];

    const invalidTokens: string[] = [];

    tickets.forEach((ticket, index) => {
      if (ticket?.status === "ok") {
        sent += 1;
        return;
      }

      const code = ticket?.details?.error ?? "";
      if (INVALID_TOKEN_ERRORS.has(code)) {
        const token = tokenBatch[index];
        if (token) invalidTokens.push(token.expo_token);
      } else {
        console.error(
          "Expo push ticket error:",
          code || ticket?.message || "unknown",
        );
      }
    });

    if (invalidTokens.length > 0) {
      const uniqueTokens = [...new Set(invalidTokens)];
      const { error } = await supabase
        .from("push_tokens")
        .update({ is_active: false })
        .in("expo_token", uniqueTokens);

      if (error) {
        console.error("Failed to deactivate push tokens:", error.message);
      } else {
        deactivated += uniqueTokens.length;
      }
    }
  }

  return { sent, deactivated };
}

async function runReminder(
  supabase: SupabaseClient,
  now: Date,
): Promise<ReminderRunResult> {
  const { data: householdsData, error: householdsError } = await supabase
    .from("households")
    .select("id, timezone, reminder_hour");

  if (householdsError) throw new Error(householdsError.message);

  const households = (householdsData ?? []) as HouseholdRow[];
  const localByHousehold = new Map<string, LocalDateParts>();
  const matchingHouseholds: HouseholdRow[] = [];

  for (const household of households) {
    try {
      const timezone = household.timezone || "America/Bogota";
      const local = getLocalParts(now, timezone);
      localByHousehold.set(household.id, local);
      if (Number(household.reminder_hour) === local.hour) {
        matchingHouseholds.push(household);
      }
    } catch (error) {
      console.error(
        `Invalid timezone for household ${household.id}:`,
        errorMessage(error),
      );
    }
  }

  if (matchingHouseholds.length === 0) {
    return { mode: "reminder", households: 0, sent: 0, skipped: 0 };
  }

  const householdIds = matchingHouseholds.map((household) => household.id);
  const businessDates = [
    ...new Set(
      householdIds.map((id) => localByHousehold.get(id)?.businessDate).filter(
        (value): value is string => Boolean(value),
      ),
    ),
  ];

  const { data: membershipsData, error: membershipsError } = await supabase
    .from("household_members")
    .select("household_id, user_id")
    .in("household_id", householdIds);

  if (membershipsError) throw new Error(membershipsError.message);

  const memberships = (membershipsData ?? []) as MembershipRow[];
  const memberKeys = new Set(
    memberships.map((member) => `${member.household_id}:${member.user_id}`),
  );

  const { data: occurrencesData, error: occurrencesError } = await supabase
    .from("occurrences")
    .select(
      "id, household_id, assignee_id, task_id, occurrence_date, created_at",
    )
    .in("household_id", householdIds)
    .eq("status", "pending")
    .in("occurrence_date", businessDates);

  if (occurrencesError) throw new Error(occurrencesError.message);

  const relevantOccurrences = ((occurrencesData ?? []) as OccurrenceRow[]).filter(
    (occurrence) => {
      const local = localByHousehold.get(occurrence.household_id);
      return (
        local !== undefined &&
        occurrence.occurrence_date === local.businessDate &&
        memberKeys.has(`${occurrence.household_id}:${occurrence.assignee_id}`)
      );
    },
  );

  if (relevantOccurrences.length === 0) {
    return {
      mode: "reminder",
      households: matchingHouseholds.length,
      sent: 0,
      skipped: 0,
    };
  }

  const taskIds = [...new Set(relevantOccurrences.map((o) => o.task_id))];
  const { data: tasksData, error: tasksError } = await supabase
    .from("tasks")
    .select("id, name")
    .in("id", taskIds);

  if (tasksError) throw new Error(tasksError.message);

  const taskNames = new Map<string, string>();
  for (const task of (tasksData ?? []) as TaskRow[]) {
    taskNames.set(task.id, task.name);
  }

  const grouped = new Map<string, ReminderRecipientGroup>();

  for (const occurrence of relevantOccurrences) {
    const key = `${occurrence.household_id}:${occurrence.assignee_id}`;
    const local = localByHousehold.get(occurrence.household_id);
    if (!local) continue;

    let group = grouped.get(key);
    if (!group) {
      group = {
        householdId: occurrence.household_id,
        userId: occurrence.assignee_id,
        businessDate: local.businessDate,
        tasks: [],
      };
      grouped.set(key, group);
    }

    group.tasks.push({
      name: taskNames.get(occurrence.task_id) ?? "Tarea",
      createdAt: occurrence.created_at,
    });
  }

  const userIds = [...new Set([...grouped.values()].map((group) => group.userId))];

  const { data: tokensData, error: tokensError } = await supabase
    .from("push_tokens")
    .select("expo_token, user_id")
    .eq("is_active", true)
    .in("user_id", userIds);

  if (tokensError) throw new Error(tokensError.message);

  const tokensByUser = new Map<string, PushTokenRow[]>();
  for (const token of (tokensData ?? []) as PushTokenRow[]) {
    const list = tokensByUser.get(token.user_id) ?? [];
    list.push(token);
    tokensByUser.set(token.user_id, list);
  }

  let sent = 0;
  let deactivated = 0;
  let skipped = 0;
  let claimed = 0;

  for (const group of grouped.values()) {
    const userTokens = tokensByUser.get(group.userId) ?? [];
    if (userTokens.length === 0) {
      skipped += 1;
      continue;
    }

    // Claim the single daily reminder for this user/date before sending.
    // Keeping the claim on transient failure guarantees at most one reminder
    // per person per day (no duplicates across cron retries/hour changes).
    const { error: claimError } = await supabase
      .from("notification_log")
      .insert({
        household_id: group.householdId,
        user_id: group.userId,
        type: "daily_reminder",
        business_date: group.businessDate,
      })
      .select("id")
      .single();

    if (claimError) {
      if (claimError.code === "23505") {
        skipped += 1;
        continue;
      }
      console.error("Failed to claim reminder:", claimError.message);
      skipped += 1;
      continue;
    }

    claimed += 1;

    group.tasks.sort(
      (a, b) =>
        a.createdAt.localeCompare(b.createdAt) ||
        a.name.localeCompare(b.name, "es"),
    );

    const content = buildReminderNotification(
      group.tasks.map((task) => task.name),
      group.businessDate,
    );

    const result = await sendExpoPush(supabase, userTokens, content, "reminders");
    sent += result.sent;
    deactivated += result.deactivated;
  }

  return {
    mode: "reminder",
    households: matchingHouseholds.length,
    users: grouped.size,
    claimed,
    sent,
    deactivated,
    skipped,
  };
}

async function runSwap(
  supabase: SupabaseClient,
  event: SwapEvent,
  swapRequestId: string,
): Promise<SwapRunResult | ErrorResult> {
  const { data: requestData, error: requestError } = await supabase
    .from("swap_requests")
    .select(
      "id, household_id, task_id, requested_by, target_user_id, requester_date, target_date, status, expired_reason",
    )
    .eq("id", swapRequestId)
    .maybeSingle();

  if (requestError) throw new Error(requestError.message);
  if (!requestData) {
    return { error: "SWAP_REQUEST_NOT_FOUND" };
  }

  const request = requestData as unknown as SwapRequestRow;

  let candidateRecipients: string[];
  switch (event) {
    case "swap_requested":
      candidateRecipients = [request.target_user_id];
      break;
    case "swap_accepted":
    case "swap_rejected":
      candidateRecipients = [request.requested_by];
      break;
    case "swap_canceled":
      candidateRecipients = [request.target_user_id];
      break;
    case "swap_expired":
      candidateRecipients = [request.requested_by, request.target_user_id];
      break;
  }

  const { data: membershipsData, error: membershipsError } = await supabase
    .from("household_members")
    .select("user_id")
    .eq("household_id", request.household_id)
    .in("user_id", candidateRecipients);

  if (membershipsError) throw new Error(membershipsError.message);

  const recipientIds = [
    ...new Set(
      ((membershipsData ?? []) as MembershipRow[]).map((row) => row.user_id),
    ),
  ];

  if (recipientIds.length === 0) {
    return { mode: "swap", event, sent: 0, deactivated: 0, recipients: 0 };
  }

  const partyIds = [...new Set([request.requested_by, request.target_user_id])];
  const [{ data: profilesData, error: profilesError }, { data: taskData, error: taskError }] =
    await Promise.all([
      supabase.from("profiles").select("id, full_name, email").in("id", partyIds),
      supabase.from("tasks").select("id, name").eq("id", request.task_id).maybeSingle(),
    ]);

  if (profilesError) throw new Error(profilesError.message);
  if (taskError) throw new Error(taskError.message);

  const profiles = new Map<string, ProfileRow>();
  for (const profile of (profilesData ?? []) as ProfileRow[]) {
    profiles.set(profile.id, profile);
  }

  const taskName = (taskData as unknown as TaskRow | null)?.name ?? "Tarea";

  const { data: tokensData, error: tokensError } = await supabase
    .from("push_tokens")
    .select("expo_token, user_id")
    .eq("is_active", true)
    .in("user_id", recipientIds);

  if (tokensError) throw new Error(tokensError.message);

  const tokens = (tokensData ?? []) as PushTokenRow[];
  if (tokens.length === 0) {
    return {
      mode: "swap",
      event,
      sent: 0,
      deactivated: 0,
      recipients: recipientIds.length,
    };
  }

  const content = buildSwapNotification({
    event,
    taskName,
    requesterName: getProfileDisplayName(profiles, request.requested_by),
    targetName: getProfileDisplayName(profiles, request.target_user_id),
    requesterDate: request.requester_date,
    targetDate: request.target_date,
    swapRequestId: request.id,
  });

  const result = await sendExpoPush(supabase, tokens, content, "swaps");

  return {
    mode: "swap",
    event,
    sent: result.sent,
    deactivated: result.deactivated,
    recipients: recipientIds.length,
  };
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "METHOD_NOT_ALLOWED" }, 405);
  }

  const configuredSecret = Deno.env.get("PUSH_CRON_SECRET") ?? "";
  if (!configuredSecret) {
    console.error("PUSH_CRON_SECRET is not configured");
    return jsonResponse({ error: "NOT_CONFIGURED" }, 500);
  }

  const providedSecret = req.headers.get("x-push-secret") ?? "";
  if (providedSecret !== configuredSecret) {
    return jsonResponse({ error: "UNAUTHORIZED" }, 401);
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: "INVALID_JSON" }, 400);
  }

  if (typeof payload !== "object" || payload === null) {
    return jsonResponse({ error: "INVALID_BODY" }, 400);
  }

  const body = payload as Record<string, unknown>;
  const mode = body.mode;

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "NOT_CONFIGURED" }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    if (mode === "reminder") {
      const result = await runReminder(supabase, new Date());
      return jsonResponse(result);
    }

    if (mode === "swap") {
      const event = body.event;
      const swapRequestId = body.swapRequestId;
      if (
        typeof event !== "string" ||
        !SWAP_EVENTS.includes(event as SwapEvent) ||
        typeof swapRequestId !== "string" ||
        swapRequestId.length === 0
      ) {
        return jsonResponse({ error: "INVALID_SWAP_PAYLOAD" }, 400);
      }

      const result = await runSwap(supabase, event as SwapEvent, swapRequestId);
      if ("error" in result) {
        return jsonResponse(result, 404);
      }
      return jsonResponse(result);
    }

    return jsonResponse({ error: "INVALID_MODE" }, 400);
  } catch (error) {
    console.error("send-push failed:", errorMessage(error));
    return jsonResponse({ error: "INTERNAL_ERROR" }, 500);
  }
});
