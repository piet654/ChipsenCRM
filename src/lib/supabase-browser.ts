import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isDemoMode } from "@/lib/demo/config";
import { createSupabaseStub } from "@/lib/demo/supabaseStub";

// Reuse a single client across the whole app instead of creating a new one
// in every component that calls this. Each instance runs its own
// auto-refresh timer against the same cookies, and multiple of them
// racing to rotate the same refresh token is what caused the session to
// randomly desync (stuck "Loading..." profile, intermittently "logged
// out" state) even though the server-side session was still fine.
let browserClient: SupabaseClient | undefined;

export function createSupabaseBrowserClient() {
  if (!browserClient) {
    browserClient = isDemoMode()
      ? (createSupabaseStub() as unknown as SupabaseClient)
      : createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
  }
  return browserClient;
}
