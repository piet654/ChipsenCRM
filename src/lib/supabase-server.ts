import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { isDemoMode } from "@/lib/demo/config";
import { createSupabaseStub } from "@/lib/demo/supabaseStub";

export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  if (isDemoMode()) return createSupabaseStub() as unknown as SupabaseClient;

  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(list) {
          try {
            list.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component context — middleware handles session refresh
          }
        },
      },
    }
  );
}
