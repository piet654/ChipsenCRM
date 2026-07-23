"use client";

import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { isDemoMode } from "@/lib/demo/config";

/**
 * Invisible component mounted in the dashboard layout.
 * Owns the single "chipsen-presence" Supabase channel:
 *   - tracks the current user (announces "I'm online")
 *   - listens for everyone else
 *   - dispatches a "chipsen:presence" window event with the Set of online user IDs
 *
 * Other components (e.g. TeamClient) listen to that event instead of
 * subscribing to the same channel — Supabase reuses channel objects by name
 * and throws if you add listeners after subscribe().
 */
export default function PresenceTracker() {
  useEffect(() => {
    if (isDemoMode()) return;

    const supabase = createSupabaseBrowserClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;

      channel = supabase.channel("chipsen-presence", {
        config: { presence: { key: user.id } },
      });

      channel
        .on("presence", { event: "sync" }, () => {
          const state = channel!.presenceState<{ user_id: string }>();
          const ids = new Set(
            Object.values(state).flat().map((p) => p.user_id)
          );
          // Cache so late-mounting components can read the current state immediately
          (window as any).__chipsenPresenceIds = ids;
          window.dispatchEvent(
            new CustomEvent("chipsen:presence", { detail: { ids } })
          );
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            await channel!.track({
              user_id: user.id,
              online_at: new Date().toISOString(),
            });
          }
        });
    });

    return () => {
      channel?.unsubscribe();
    };
  }, []);

  return null;
}
