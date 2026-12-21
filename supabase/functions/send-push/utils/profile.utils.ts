import type { ProfileRow } from "../types/database.types.ts";

export function getProfileDisplayName(
  profiles: Map<string, ProfileRow>,
  userId: string,
): string {
  const profile = profiles.get(userId);
  const fullName = profile?.full_name?.trim();
  if (fullName) return fullName;
  const email = profile?.email?.trim();
  if (email) return email.split("@")[0];
  return "Un integrante";
}
