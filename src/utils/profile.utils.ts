type ProfileNameLike = {
  full_name?: string | null;
  email?: string | null;
};

export function getProfileDisplayName(profile: ProfileNameLike | null | undefined): string {
  const name = profile?.full_name?.trim();
  if (name) {
    return name;
  }
  const email = profile?.email?.trim();
  if (email) {
    return email;
  }
  return '';
}
