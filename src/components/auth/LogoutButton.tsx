"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

export default function LogoutButton() {
  const supabase = createSupabaseBrowserClient();

  async function logout() {
    await supabase.auth.signOut();
    // Hard navigation, not router.push — this guarantees a clean request
    // through middleware with the now-cleared cookies, instead of racing
    // with UserMenu's own onAuthStateChange("SIGNED_OUT") redirect, which
    // now fires too since both components share one client.
    window.location.href = "/login";
  }

  return (
    <button
      onClick={logout}
      className="w-full text-left px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition text-sm"
    >
      Sign Out
    </button>
  );
}
