import { DEMO_USER_ID, DEMO_USER_EMAIL } from "./config";

/**
 * A Supabase-shaped object that never throws and never talks to a network.
 *
 * This is a SAFETY NET, not the primary demo data source — the primary
 * source is `src/lib/demo/fixtures/*` accessed through `src/lib/data/*`.
 * This stub exists so that any call site NOT yet migrated to the data
 * layer (there are ~150+ `.from()`/`.auth.` call sites across the app)
 * degrades to "did nothing, returned empty" instead of crashing the page
 * when `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY` are absent.
 *
 * `.auth.getUser()` resolves a fake signed-in demo user (not null) so
 * components/routes that gate on "is someone logged in" don't redirect
 * to /login or 401 — matching the "no login required" goal even for
 * code paths this refactor didn't get to individually. `.from("profiles")`
 * is special-cased to return a believable demo profile row (used by
 * SettingsForm and other components that query it directly) instead of
 * null, so those screens aren't blank even though they weren't migrated
 * to the typed data layer.
 */

const DEMO_SUPABASE_USER = {
  id: DEMO_USER_ID,
  email: DEMO_USER_EMAIL,
  user_metadata: { name: "Alex Morgan" },
  app_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
};

const DEMO_PROFILE_ROW = {
  id: DEMO_USER_ID,
  name: "Alex Morgan",
  avatar_url: null,
  team_name: "Chipsen Realty",
  role: "admin",
  department: "Sales",
  status: "online",
  phone: "+353 87 555 0148",
  email_style_example: null,
  whatsapp_style_example: null,
  ai_personality: {
    communicationStyle: 60, messageLength: 50, emojiUsage: 30, salesStyle: 55, urgency: 45,
  },
  ai_automation: {
    followupEmail: true, whatsappMissedCall: true, summarizeLeads: true, summarizeInbox: true,
    suggestBestAction: true, suggestFollowupTime: true, propertyDescriptions: true, socialMediaCaptions: false,
  },
  notification_settings: { channels: { inApp: true, email: true, whatsapp: false, browser: true } },
  gmail_email: null,
  gmail_access_token: null,
  gmail_refresh_token: null,
  gmail_token_expiry: null,
  is_active: true,
  last_active: new Date().toISOString(),
};

function createQueryStub(table: string): any {
  const isProfiles = table === "profiles";
  const rowResult = isProfiles ? { data: DEMO_PROFILE_ROW, error: null } : { data: null, error: null };
  const listResult = isProfiles
    ? { data: [DEMO_PROFILE_ROW], error: null, count: 1 }
    : { data: [], error: null, count: 0 };

  const handler: ProxyHandler<() => void> = {
    get(_target, prop) {
      if (prop === "then") {
        // Terminal await without an explicit .single()/.maybeSingle() —
        // most call sites expect an array here.
        return (resolve: (v: unknown) => void) => resolve(listResult);
      }
      if (prop === "single" || prop === "maybeSingle") {
        return () => Promise.resolve(rowResult);
      }
      if (prop === "catch" || prop === "finally") {
        return undefined;
      }
      // Any chain method (select/insert/update/delete/upsert/eq/neq/gte/
      // lte/order/limit/in/or/match/...) — keep chaining on the same stub.
      return (..._args: unknown[]) => proxy;
    },
  };

  const proxy = new Proxy(() => {}, handler);
  return proxy;
}

function createChannelStub() {
  const channel = {
    on: (..._args: unknown[]) => channel,
    subscribe: (_cb?: (status: string) => void) => channel,
    track: async (..._args: unknown[]) => ({ data: null, error: null }),
    untrack: async () => ({ data: null, error: null }),
    unsubscribe: async () => "ok",
    presenceState: () => ({}),
  };
  return channel;
}

export function createSupabaseStub() {
  return {
    auth: {
      getUser: async () => ({ data: { user: DEMO_SUPABASE_USER }, error: null }),
      getSession: async () => ({
        data: { session: { user: DEMO_SUPABASE_USER } },
        error: null,
      }),
      signInWithPassword: async () => ({
        data: { user: DEMO_SUPABASE_USER, session: null },
        error: null,
      }),
      signUp: async () => ({
        data: { user: DEMO_SUPABASE_USER, session: null },
        error: null,
      }),
      signOut: async () => ({ error: null }),
      updateUser: async () => ({ data: { user: DEMO_SUPABASE_USER }, error: null }),
      onAuthStateChange: (_cb: (...args: unknown[]) => void) => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
    },
    from: (table: string) => createQueryStub(table),
    channel: (_name: string, _opts?: unknown) => createChannelStub(),
    removeChannel: (_channel: unknown) => {},
    storage: {
      from: (_bucket: string) => ({
        upload: async () => ({ data: null, error: null }),
        getPublicUrl: (_path: string) => ({ data: { publicUrl: "" } }),
      }),
    },
  };
}
