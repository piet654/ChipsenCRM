/**
 * Single source of truth for whether the app is running in Demo Mode.
 *
 * Demo Mode auto-activates whenever Supabase isn't configured (the one
 * blocking dependency for auth + every data read/write), so the app boots
 * and works fully with zero env vars — for recruiters cloning the repo or
 * viewing the deployed Vercel preview without any setup.
 *
 * Only reads NEXT_PUBLIC_* vars so this evaluates identically in Edge
 * middleware, Node server components/route handlers, and the browser bundle
 * (Next.js inlines NEXT_PUBLIC_* at build time everywhere).
 */
export function isDemoMode(): boolean {
  const override = process.env.NEXT_PUBLIC_DEMO_MODE;
  if (override === "true") return true;
  if (override === "false") return false;

  return (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

// Fixed, deterministic IDs so demo data can be cross-referenced (FKs,
// "current user" attribution) without generating a real UUID each run.
export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000001";
export const DEMO_USER_EMAIL = "alex@demo.chipsen.app";
export const DEMO_TEAM_NAME = "Chipsen Realty";
