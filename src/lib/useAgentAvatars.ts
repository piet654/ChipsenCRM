"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

export function useAgentAvatars() {
  const [avatars, setAvatars] = useState<Record<string, string>>({});

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase
      .from("profiles")
      .select("name, avatar_url")
      .then(({ data }) => {
        if (!data) return;
        const map: Record<string, string> = {};
        for (const profile of data) {
          if (profile.name && profile.avatar_url) {
            map[profile.name] = profile.avatar_url;
          }
        }
        setAvatars(map);
      });
  }, []);

  return avatars;
}
