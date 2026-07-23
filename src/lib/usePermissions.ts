"use client";

import { useState, useEffect, useCallback } from "react";

export type Permissions = {
  dashboard: boolean;
  analytics: boolean;
  leads: boolean;
  pipeline: boolean;
  calendar: boolean;
  properties: boolean;
  inbox: boolean;
  tasks: boolean;
  settings: boolean;
  team: boolean;
  billing: boolean;
  export: boolean;
  delete_records: boolean;
  manage_members: boolean;
  manage_roles: boolean;
};

const DEFAULT_OWNER_PERMISSIONS: Permissions = {
  dashboard: true, analytics: true, leads: true, pipeline: true,
  calendar: true, properties: true, inbox: true, tasks: true,
  settings: true, team: true, billing: true, export: true,
  delete_records: true, manage_members: true, manage_roles: true,
};

let cachedPerms: { role: string; permissions: Permissions } | null = null;

export function usePermissions() {
  const [role, setRole] = useState<string>("agent");
  const [permissions, setPermissions] = useState<Permissions>(DEFAULT_OWNER_PERMISSIONS);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (cachedPerms) {
      setRole(cachedPerms.role);
      setPermissions(cachedPerms.permissions);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/team/permissions");
      const data = await res.json();
      const result = {
        role: data.role ?? "agent",
        permissions: { ...DEFAULT_OWNER_PERMISSIONS, ...data.permissions },
      };
      cachedPerms = result;
      setRole(result.role);
      setPermissions(result.permissions);
    } catch {
      // Default to full access on error so the app doesn't break
      setPermissions(DEFAULT_OWNER_PERMISSIONS);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Call this after a role/permission change to refresh
  function invalidate() {
    cachedPerms = null;
    if (typeof window !== "undefined") {
      // @ts-ignore
      window.__chipsen_perms_cache = null;
    }
    load();
  }

  return { role, permissions, loading, invalidate };
}
