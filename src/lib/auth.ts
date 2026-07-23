import { createSupabaseServerClient } from "./supabase-server";

export async function getUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export function getUserDisplayName(user: { user_metadata?: { name?: string }; email?: string } | null): string {
  return user?.user_metadata?.name ?? user?.email ?? "Unknown";
}
