"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import LogoutButton from "./LogoutButton";

function initials(name: string) {
  return name.split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

export default function UserMenu({
  initialName,
  initialAvatar,
}: {
  initialName: string;
  initialAvatar: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [userName, setUserName] = useState(initialName);
  const [userAvatar, setUserAvatar] = useState(initialAvatar);
  const ref = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();

    async function refreshProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase.from("profiles").select("name, avatar_url").eq("id", user.id).single();
      setUserName(profile?.name ?? user.user_metadata?.name ?? user.email ?? "Unknown");
      setUserAvatar(profile?.avatar_url ?? null);
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") { window.location.href = "/login"; return; }
      if (event === "SIGNED_IN" || event === "USER_UPDATED") refreshProfile();
    });

    return () => { subscription.unsubscribe(); };
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-3 w-full px-2 py-2 rounded-xl hover:bg-slate-800 transition group"
      >
        {/* Avatar with green online dot */}
        <div className="relative flex-shrink-0">
          {userAvatar ? (
            <img src={userAvatar} alt={userName} className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center text-xs font-bold text-white">
              {initials(userName)}
            </div>
          )}
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-900" />
        </div>

        {/* Name + View profile */}
        <div className="flex-1 min-w-0 text-left">
          <p className="text-sm font-semibold text-white leading-tight truncate">{userName}</p>
          <p className="text-[11px] text-slate-400 group-hover:text-slate-300 transition">View profile</p>
        </div>

        {/* Chevron */}
        <svg className="w-4 h-4 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d={open ? "M19 9l-7 7-7-7" : "M5 15l7-7 7 7"} />
        </svg>
      </button>

      {open && (
        <div className="absolute bottom-full left-0 mb-1 w-full bg-slate-800 border border-slate-700 rounded-xl p-1 shadow-lg z-10">
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
            Profile & Settings
          </Link>
          <div className="h-px bg-slate-700 my-1" />
          <LogoutButton />
        </div>
      )}
    </div>
  );
}
