import { createClient } from "@supabase/supabase-js";
import { isDemoMode } from "@/lib/demo/config";
import { createSupabaseStub } from "@/lib/demo/supabaseStub";

export const supabase = isDemoMode()
  ? (createSupabaseStub() as unknown as ReturnType<typeof createClient>)
  : createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );