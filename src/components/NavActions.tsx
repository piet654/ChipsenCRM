"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { useRouter } from "next/navigation";

function initials(name: string) {
  return name.split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

function timeAgo(date: string) {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

type Notif = {
  id: string; type: string; title: string;
  body: string | null; link: string | null;
  read: boolean; created_at: string;
};

const TYPE_BG: Record<string, string> = {
  email: "#EFF6FF", lead: "#ECFDF5", appointment: "#F5F3FF", ai: "#FFF7ED", system: "#F1F5F9",
};

export default function NavActions() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [showUser, setShowUser] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const bellRef = useRef<HTMLDivElement>(null);
  const knownIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      supabase.from("profiles").select("name").eq("id", user.id).single().then(({ data }) => {
        setUserName(data?.name ?? user.user_metadata?.name ?? user.email ?? "");
      });
    });
  }, []);

  const loadNotifs = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      const incoming: Notif[] = data.notifications ?? [];
      setNotifs(incoming);
      if ("Notification" in window && Notification.permission === "granted") {
        const fresh = incoming.filter(n => !n.read && !knownIds.current.has(n.id));
        for (const n of fresh) {
          new Notification(`Chipsen — ${n.title}`, { body: n.body ?? "", icon: "/favicon.png" });
        }
      }
      incoming.forEach(n => knownIds.current.add(n.id));
    } catch {}
  }, []);

  useEffect(() => {
    loadNotifs();
    const interval = setInterval(loadNotifs, 30_000);
    return () => clearInterval(interval);
  }, [loadNotifs]);

  useEffect(() => {
    if (!showNotifs) return;
    function handler(e: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setShowNotifs(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showNotifs]);

  async function markRead(id?: string) {
    await fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "mark_read", id }) });
    setNotifs(prev => id ? prev.map(n => n.id === id ? { ...n, read: true } : n) : prev.map(n => ({ ...n, read: true })));
  }

  async function deleteNotif(id?: string) {
    await fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", id }) });
    setNotifs(prev => id ? prev.filter(n => n.id !== id) : []);
  }

  function handleNotifClick(n: Notif) {
    markRead(n.id);
    if (n.link) router.push(n.link);
    setShowNotifs(false);
  }

  const unread = notifs.filter(n => !n.read).length;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      {/* Bell */}
      <div ref={bellRef} style={{ position: "relative" }}>
        <button onClick={() => setShowNotifs(v => !v)} style={{ width: 36, height: 36, borderRadius: 10, border: "1px solid #E2E8F0", background: showNotifs ? "#F0FDF9" : "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", position: "relative", color: showNotifs ? "#10B981" : "#64748B" }}>
          <svg style={{ width: 17, height: 17 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
          </svg>
          {unread > 0 && <span style={{ position: "absolute", top: -3, right: -3, minWidth: 16, height: 16, borderRadius: 999, background: "#10B981", color: "white", fontSize: 9, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid white", padding: "0 3px" }}>{unread > 9 ? "9+" : unread}</span>}
        </button>

        {showNotifs && (
          <div style={{ position: "absolute", top: "calc(100% + 10px)", right: 0, width: 380, background: "white", borderRadius: 16, border: "1px solid #E2E8F0", boxShadow: "0 16px 48px rgba(15,23,42,.14)", zIndex: 999, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px 12px", borderBottom: "1px solid #F1F5F9" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}>Notifications</span>
                {unread > 0 && <span style={{ fontSize: 11, fontWeight: 700, background: "#10B981", color: "white", padding: "1px 7px", borderRadius: 999 }}>{unread}</span>}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {unread > 0 && <button onClick={() => markRead()} style={{ fontSize: 12, fontWeight: 600, color: "#10B981", background: "none", border: "none", cursor: "pointer" }}>Mark all read</button>}
                {notifs.length > 0 && <button onClick={() => deleteNotif()} style={{ fontSize: 12, fontWeight: 600, color: "#94A3B8", background: "none", border: "none", cursor: "pointer" }}>Clear all</button>}
              </div>
            </div>
            <div style={{ maxHeight: 440, overflowY: "auto" }}>
              {notifs.length === 0 ? (
                <div style={{ padding: "48px 24px", textAlign: "center" }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                    <svg style={{ width: 20, height: 20, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>
                  </div>
                  <p style={{ fontSize: 14, fontWeight: 600, color: "#475569", margin: "0 0 4px" }}>All caught up</p>
                  <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>No notifications yet</p>
                </div>
              ) : notifs.map(n => (
                <div key={n.id} onClick={() => handleNotifClick(n)} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 18px", background: n.read ? "white" : "#F8FAFC", borderBottom: "1px solid #F8FAFC", cursor: n.link ? "pointer" : "default" }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#F8FAFC"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = n.read ? "white" : "#F8FAFC"}
                >
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: TYPE_BG[n.type] ?? "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 16 }}>
                    {n.type === "email" ? "✉️" : n.type === "lead" ? "👤" : n.type === "appointment" ? "📅" : n.type === "ai" ? "✨" : "🔔"}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <p style={{ fontSize: 13, fontWeight: n.read ? 500 : 700, color: "#0F172A", margin: "0 0 3px", lineHeight: 1.3 }}>{n.title}</p>
                      <span style={{ fontSize: 10, color: "#94A3B8", whiteSpace: "nowrap", flexShrink: 0 }}>{timeAgo(n.created_at)}</span>
                    </div>
                    {n.body && <p style={{ fontSize: 12, color: "#64748B", margin: 0, lineHeight: 1.5 }}>{n.body}</p>}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0 }}>
                    {!n.read && <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#10B981" }} />}
                    <button onClick={e => { e.stopPropagation(); deleteNotif(n.id); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#CBD5E1", fontSize: 16, lineHeight: 1 }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#EF4444"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "#CBD5E1"}
                    >×</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* User avatar */}
      {userName && (
        <div style={{ position: "relative" }}>
          <button onClick={() => setShowUser(v => !v)} style={{ display: "flex", alignItems: "center", gap: 8, height: 36, paddingLeft: 8, paddingRight: 12, borderRadius: 10, border: "1px solid #E2E8F0", background: "white", cursor: "pointer" }}>
            <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: "#059669" }}>{initials(userName)}</div>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#475569", maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{userName.split(" ")[0]}</span>
            <svg style={{ width: 12, height: 12, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
          </button>
          {showUser && (
            <>
              <div onClick={() => setShowUser(false)} style={{ position: "fixed", inset: 0, zIndex: 100 }} />
              <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 180, background: "white", border: "1px solid #E2E8F0", borderRadius: 12, boxShadow: "0 8px 24px rgba(15,23,42,.10)", zIndex: 200, overflow: "hidden" }}>
                <div style={{ padding: "12px 14px", borderBottom: "1px solid #F1F5F9" }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", margin: 0 }}>{userName}</p>
                  <p style={{ fontSize: 11, color: "#94A3B8", margin: "2px 0 0" }}>Agent</p>
                </div>
                {[{ label: "Settings", href: "/settings" }, { label: "Sign out", href: "/api/auth/signout" }].map(item => (
                  <a key={item.label} href={item.href} onClick={() => setShowUser(false)}
                    style={{ display: "block", padding: "9px 14px", fontSize: 13, fontWeight: 500, color: item.label === "Sign out" ? "#EF4444" : "#475569", textDecoration: "none" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#F8FAFC"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ""}
                  >{item.label}</a>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
