export function getSupabaseUrl(): string | null {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  return value && value.length > 0 ? value : null;
}

export function getSupabasePublicKey(): string | null {
  const publishable =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || null;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || null;
  return publishable ?? anon;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabasePublicKey());
}

export function getAdminAllowlistIds(): string[] {
  const raw = process.env.ADMIN_USER_IDS ?? '';
  return raw
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0);
}
