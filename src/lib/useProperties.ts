"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

export function useProperties() {
  const [properties, setProperties] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase
      .from("properties")
      .select("id, name")
      .order("name")
      .then(({ data }) => {
        if (data) setProperties(data);
      });
  }, []);

  return properties;
}
