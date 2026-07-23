"use client";

import { useState, useEffect, useCallback, useRef } from "react";

// ─── Types ─────────────────────────────────────────────────────────────────────
type Thread = {
  id: string;
  subject: string;
  from: string;
  to: string;
  snippet: string;
  date: string;
  unread: boolean;
  starred: boolean;
  messageCount: number;
};

type Message = {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  body: string;
  isHtml: boolean;
  unread: boolean;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function parseName(from: string) {
  const m = from.match(/^"?([^"<]+)"?\s*</);
  return m ? m[1].trim() : from.replace(/<.*>/, "").trim() || from;
}

function parseEmail(from: string) {
  const m = from.match(/<(.+)>/);
  return m ? m[1] : from;
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).map(p => p[0]).slice(0, 2).join("").toUpperCase();
}

const COLORS = ["#10B981","#7C3AED","#3B82F6","#F59E0B","#EF4444","#8B5CF6","#EC4899","#14B8A6"];
function avatarColor(name: string) {
  let n = 0;
  for (const c of name) n = (n * 31 + c.charCodeAt(0)) & 0xffff;
  return COLORS[n % COLORS.length];
}

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const color = avatarColor(name);
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: color + "22", color, fontSize: size * 0.35, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, border: `1.5px solid ${color}33` }}>
      {initials(name)}
    </div>
  );
}

function Spinner() {
  return (
    <svg style={{ width: 18, height: 18, animation: "spin 1s linear infinite" }} fill="none" viewBox="0 0 24 24">
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  );
}

// ─── Connect screen ────────────────────────────────────────────────────────────
function ConnectGmail() {
  return (
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "#F8FAFC" }}>
      <div style={{ textAlign: "center", maxWidth: "380px", padding: "0 24px" }}>
        <div style={{ width: 64, height: 64, borderRadius: "18px", background: "linear-gradient(135deg,#10B981,#059669)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
          <svg style={{ width: 32, height: 32, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: "#0F172A", margin: "0 0 10px" }}>Connect your Gmail</h2>
        <p style={{ fontSize: 14, color: "#64748B", lineHeight: 1.7, margin: "0 0 28px" }}>
          Connect your Gmail account to read and send emails directly from Chipsen. Your emails stay in your inbox.
        </p>
        <a
          href="/api/auth/gmail"
          style={{ display: "inline-flex", alignItems: "center", gap: 10, height: 44, padding: "0 24px", borderRadius: 12, background: "#0F172A", color: "white", fontSize: 14, fontWeight: 600, textDecoration: "none" }}
        >
          <svg style={{ width: 18, height: 18 }} viewBox="0 0 24 24" fill="currentColor">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Connect Gmail
        </a>
        <p style={{ fontSize: 12, color: "#94A3B8", marginTop: 16 }}>
          You can disconnect at any time from Settings
        </p>
      </div>
    </div>
  );
}

// ─── Main ──────────────────────────────────────────────────────────────────────
export default function InboxClient() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [tab, setTab] = useState<"all" | "unread" | "starred" | "mentions" | "sent">("all");
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");
  const [status, setStatus] = useState<"loading" | "not_connected" | "ready" | "error">("loading");
  const [threadLoading, setThreadLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [context, setContext] = useState<{ lead: any; property: any } | null>(null);
  const [allProperties, setAllProperties] = useState<any[]>([]);
  const [showPropertyPicker, setShowPropertyPicker] = useState(false);
  const [propertySearch, setPropertySearch] = useState("");
  const [newCount, setNewCount] = useState(0);
  const knownIds = useRef<Set<string>>(new Set());

  const loadThreads = useCallback(async () => {
    setStatus("loading");
    setNewCount(0);
    knownIds.current = new Set();
    try {
      const res = await fetch(`/api/inbox/threads?tab=${tab}&q=${encodeURIComponent(search)}`);
      const data = await res.json();
      if (data.error === "not_connected") { setStatus("not_connected"); return; }
      if (data.error) { setStatus("error"); return; }
      const threads: Thread[] = data.threads ?? [];
      setThreads(threads);
      threads.forEach(t => knownIds.current.add(t.id));
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [tab, search]);

  // Initial load
  useEffect(() => { loadThreads(); }, [loadThreads]);

  // Background polling — check for new emails every 30s
  useEffect(() => {
    if (status === "not_connected") return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/inbox/threads?tab=${tab}&q=${encodeURIComponent(search)}`);
        const data = await res.json();
        if (!data.threads) return;

        const incoming: Thread[] = data.threads;

        // First poll: just seed known IDs, don't show banner
        if (knownIds.current.size === 0) {
          incoming.forEach(t => knownIds.current.add(t.id));
          return;
        }

        const fresh = incoming.filter(t => !knownIds.current.has(t.id));
        if (fresh.length > 0) {
          fresh.forEach(t => knownIds.current.add(t.id));
          setNewCount(prev => prev + fresh.length);
          setThreads(incoming); // silently update list
        }
      } catch {}
    };

    // Seed IDs on first run then poll every 30s
    const seedTimer = setTimeout(() => {
      poll();
      const interval = setInterval(poll, 30_000);
      return () => clearInterval(interval);
    }, 5_000);

    return () => clearTimeout(seedTimer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, tab, search]);

  async function selectThread(id: string) {
    setSelectedId(id);
    setMessages([]);
    setContext(null);
    setShowPropertyPicker(false);
    setPropertySearch("");
    setThreadLoading(true);
    const thread = threads.find(t => t.id === id);

    // Fetch thread first
    const threadRes = await fetch(`/api/inbox/thread?id=${id}`);
    const threadData = await threadRes.json();
    const msgs: Message[] = threadData.messages ?? [];
    setMessages(msgs);
    setThreadLoading(false);

    // Then fetch context with body text for better property detection
    if (thread) {
      const bodyText = msgs
        .map(m => m.snippet || "")
        .join(" ")
        .slice(0, 500); // first 500 chars is enough for property detection
      const ctxRes = await fetch(
        `/api/inbox/context?email=${encodeURIComponent(parseEmail(thread.from))}&subject=${encodeURIComponent(thread.subject)}&body=${encodeURIComponent(bodyText)}`
      );
      const ctxData = await ctxRes.json();
      setContext(ctxData);
      if (ctxData.allProperties?.length) setAllProperties(ctxData.allProperties);
    }

    setThreads(prev => prev.map(t => t.id === id ? { ...t, unread: false } : t));
  }

  async function modifyThread(id: string, action: string) {
    await fetch("/api/inbox/modify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ threadId: id, action }),
    });
    if (action === "star" || action === "unstar") {
      setThreads(prev => prev.map(t => t.id === id ? { ...t, starred: action === "star" } : t));
    }
    if (action === "archive" || action === "trash") {
      setThreads(prev => prev.filter(t => t.id !== id));
      setSelectedId(null);
    }
  }

  async function sendReply() {
    if (!reply.trim() || !selectedId) return;
    setSending(true);
    const currentThread = threads.find(t => t.id === selectedId);
    const lastMsg = messages[messages.length - 1];
    await fetch("/api/inbox/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: parseEmail(lastMsg?.from ?? currentThread?.from ?? ""),
        subject: currentThread?.subject ?? "",
        body: reply,
        threadId: selectedId,
        inReplyTo: lastMsg?.id,
      }),
    });
    setSending(false);
    setReply("");
    // Reload thread to show sent message
    selectThread(selectedId);
  }

  const openThread = threads.find(t => t.id === selectedId) ?? null;
  const unreadCount = threads.filter(t => t.unread).length;
  const allChecked = threads.length > 0 && threads.every(t => selected.has(t.id));

  function toggleCheck(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (allChecked) {
      setSelected(new Set());
    } else {
      setSelected(new Set(threads.map(t => t.id)));
    }
  }

  async function deleteSelected() {
    if (!selected.size) return;
    setDeleting(true);
    await Promise.all(
      Array.from(selected).map(id =>
        fetch("/api/inbox/modify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ threadId: id, action: "trash" }),
        })
      )
    );
    setThreads(prev => prev.filter(t => !selected.has(t.id)));
    if (selectedId && selected.has(selectedId)) setSelectedId(null);
    setSelected(new Set());
    setDeleting(false);
  }

  if (status === "not_connected") {
    return <ConnectGmail />;
  }

  return (
    <div style={{ display: "flex", height: "100%", background: "#F8FAFC", overflow: "hidden", width: "100%" }}>

      {/* ── LEFT: Thread list — 25% ── */}
      <div style={{ width: "25%", flexShrink: 0, flexGrow: 0, display: "flex", flexDirection: "column", borderRight: "1px solid #E2E8F0", background: "white", overflow: "hidden", height: "100%" }}>
        <div style={{ padding: "20px 20px 14px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
            <h1 style={{ fontSize: "22px", fontWeight: 700, color: "#0F172A", margin: 0 }}>Inbox</h1>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {unreadCount > 0 && <span style={{ fontSize: 11, fontWeight: 700, background: "#10B981", color: "white", padding: "2px 8px", borderRadius: 999 }}>{unreadCount}</span>}
              <button onClick={loadThreads} style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid #E2E8F0", background: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#64748B" }} title="Refresh">
                <svg style={{ width: 13, height: 13 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" /></svg>
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 2, background: "#F8FAFC", borderRadius: 10, padding: 3, marginBottom: 12 }}>
            {(["all","unread","starred","mentions","sent"] as const).map(t => (
              <button key={t} onClick={() => setTab(t)} style={{ flex: 1, height: 28, borderRadius: 7, fontSize: 12, fontWeight: 600, border: "none", cursor: "pointer", background: tab === t ? "white" : "transparent", color: tab === t ? "#0F172A" : "#94A3B8", boxShadow: tab === t ? "0 1px 3px rgba(15,23,42,.08)" : "none", transition: "all 150ms" }}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          {/* Search */}
          <div style={{ position: "relative" }}>
            <svg style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", width: 14, height: 14, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" /></svg>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search messages..." style={{ width: "100%", height: 36, paddingLeft: 32, paddingRight: 12, borderRadius: 10, border: "1px solid #E2E8F0", background: "#F8FAFC", fontSize: 13, color: "#0F172A", outline: "none", boxSizing: "border-box" }} />
          </div>
        </div>

        {/* New emails banner */}
        {newCount > 0 && (
          <button
            onClick={() => { setNewCount(0); loadThreads(); }}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 7, width: "100%", padding: "9px 16px", background: "#10B981", color: "white", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", flexShrink: 0 }}
          >
            <svg style={{ width: 14, height: 14 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" /></svg>
            {newCount} new {newCount === 1 ? "email" : "emails"} — click to load
          </button>
        )}

        {/* Bulk action bar */}
        {selected.size > 0 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", background: "#FEF2F2", borderBottom: "1px solid #FECACA" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" checked={allChecked} onChange={toggleAll} style={{ width: 15, height: 15, cursor: "pointer", accentColor: "#EF4444" }} />
              <span style={{ fontSize: 13, fontWeight: 600, color: "#DC2626" }}>{selected.size} selected</span>
            </div>
            <button
              onClick={deleteSelected}
              disabled={deleting}
              style={{ display: "flex", alignItems: "center", gap: 6, height: 30, padding: "0 12px", borderRadius: 8, border: "none", background: "#EF4444", color: "white", fontSize: 12, fontWeight: 600, cursor: deleting ? "not-allowed" : "pointer", opacity: deleting ? 0.6 : 1 }}
            >
              {deleting ? <Spinner /> : <svg style={{ width: 13, height: 13 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916" /></svg>}
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        )}

        {/* Thread list */}
        <div style={{ flex: 1, overflowY: "auto" }}>
          {status === "loading" ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "48px 0", color: "#94A3B8", gap: 10 }}>
              <Spinner /> Loading...
            </div>
          ) : threads.length === 0 ? (
            <div style={{ padding: "48px 20px", textAlign: "center", color: "#94A3B8", fontSize: 13 }}>No conversations found</div>
          ) : threads.map(thread => {
            const isOpen = thread.id === selectedId;
            const isChecked = selected.has(thread.id);
            const displayName = tab === "sent" ? parseName(thread.to) : parseName(thread.from);
            return (
              <div
                key={thread.id}
                onClick={() => selectThread(thread.id)}
                style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 16px 12px 12px", background: isChecked ? "#FFF1F2" : isOpen ? "#F0FDF9" : "white", borderLeft: isChecked ? "3px solid #EF4444" : isOpen ? "3px solid #10B981" : "3px solid transparent", cursor: "pointer", transition: "all 150ms", borderBottom: "1px solid #F8FAFC" }}
                onMouseEnter={e => { if (!isOpen && !isChecked) (e.currentTarget as HTMLElement).style.background = "#F8FAFC"; }}
                onMouseLeave={e => { if (!isOpen && !isChecked) (e.currentTarget as HTMLElement).style.background = "white"; }}
              >
                {/* Checkbox */}
                <div onClick={e => toggleCheck(thread.id, e)} style={{ paddingTop: 2, flexShrink: 0 }}>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => {}}
                    style={{ width: 15, height: 15, cursor: "pointer", accentColor: "#EF4444" }}
                  />
                </div>
                <Avatar name={displayName} size={40} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 3 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, overflow: "hidden" }}>
                      {tab === "sent" && <span style={{ fontSize: 10, color: "#94A3B8", fontWeight: 600, flexShrink: 0 }}>To:</span>}
                      <span style={{ fontSize: 14, fontWeight: thread.unread ? 700 : 600, color: "#0F172A", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "145px" }}>{displayName}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                      {thread.starred && <svg style={{ width: 11, height: 11, color: "#F59E0B", fill: "#F59E0B" }} viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>}
                      <span style={{ fontSize: 11, color: "#94A3B8", whiteSpace: "nowrap" }}>{thread.date}</span>
                      {thread.unread && <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#10B981" }} />}
                    </div>
                  </div>

                  <p style={{ fontSize: 13, fontWeight: thread.unread ? 600 : 400, color: "#475569", margin: "0 0 3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{thread.subject}</p>
                  <p style={{ fontSize: 12, color: "#94A3B8", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{thread.snippet}</p>
                  {thread.messageCount > 1 && (
                    <span style={{ fontSize: 10, color: "#94A3B8", marginTop: 4, display: "inline-block" }}>{thread.messageCount} messages</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ padding: "10px 20px", borderTop: "1px solid #F1F5F9", fontSize: 12, color: "#94A3B8" }}>
          {threads.length} conversation{threads.length !== 1 ? "s" : ""}
        </div>
      </div>

      {/* ── CENTER: Message view — 50% ── */}
      <div style={{ width: "50%", flexShrink: 0, flexGrow: 0, display: "flex", flexDirection: "column", overflow: "hidden", height: "100%", borderRight: "1px solid #E2E8F0" }}>
        {!openThread ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", flexDirection: "column", gap: 12 }}>
            <svg style={{ width: 40, height: 40 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>
            <span style={{ fontSize: 14 }}>Select a conversation</span>
          </div>
        ) : (
          <>
            {/* Toolbar */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", height: 52, borderBottom: "1px solid #E2E8F0", background: "white", flexShrink: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
                {[
                  { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"/></svg>, title: "Back", action: () => setSelectedId(null) },
                  { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"/></svg>, title: "Archive", action: () => modifyThread(openThread.id, "archive") },
                  { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916"/></svg>, title: "Delete", action: () => modifyThread(openThread.id, "trash") },
                  { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"/></svg>, title: "Mark unread", action: () => modifyThread(openThread.id, "unread") },
                ].map((btn, i) => (
                  <button key={i} onClick={btn.action} title={btn.title} style={{ width: 30, height: 30, borderRadius: 7, border: "none", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#64748B" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#F1F5F9"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                  >{btn.icon}</button>
                ))}
                <div style={{ width: 1, height: 18, background: "#E2E8F0", margin: "0 4px" }} />
                <button onClick={() => modifyThread(openThread.id, openThread.starred ? "unstar" : "star")} title="Star" style={{ width: 30, height: 30, borderRadius: 7, border: "none", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: openThread.starred ? "#F59E0B" : "#64748B" }}>
                  <svg style={{ width: 14, height: 14, fill: openThread.starred ? "#F59E0B" : "none" }} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" /></svg>
                </button>
              </div>
              <span style={{ fontSize: 12, color: "#94A3B8" }}>{openThread.messageCount} message{openThread.messageCount !== 1 ? "s" : ""}</span>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: "auto", padding: "28px 36px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: "#0F172A", margin: 0 }}>{openThread.subject || "(no subject)"}</h2>
                <span style={{ fontSize: 11, fontWeight: 600, background: "#EFF6FF", color: "#3B82F6", padding: "3px 10px", borderRadius: 999 }}>Inbox</span>
              </div>

              {threadLoading ? (
                <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#94A3B8", padding: "24px 0" }}><Spinner /> Loading messages...</div>
              ) : messages.map((msg, i) => (
                <div key={msg.id} style={{ marginBottom: 28 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                    <Avatar name={parseName(msg.from)} size={38} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                        <div>
                          <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{parseName(msg.from)}</span>
                          <span style={{ fontSize: 11, color: "#94A3B8", marginLeft: 8 }}>to me</span>
                        </div>
                        <span style={{ fontSize: 12, color: "#94A3B8" }}>{msg.date}</span>
                      </div>
                      {msg.isHtml ? (
                        <iframe
                          srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;line-height:1.7;color:#334155;}img{max-width:100%;height:auto;}a{color:#10B981;}</style></head><body>${msg.body}</body></html>`}
                          style={{ width: "100%", border: "none", display: "block", minHeight: 100 }}
                          sandbox="allow-same-origin allow-popups"
                          title="Email content"
                          onLoad={(e) => {
                            const frame = e.currentTarget;
                            try {
                              const h = frame.contentDocument?.body?.scrollHeight;
                              if (h) frame.style.height = h + 24 + "px";
                            } catch {}
                          }}
                        />
                      ) : (
                        <div style={{ fontSize: 14, color: "#334155", lineHeight: 1.8, whiteSpace: "pre-wrap" }}>{msg.body}</div>
                      )}
                    </div>
                  </div>
                  {i < messages.length - 1 && <div style={{ marginLeft: 52, marginTop: 20, borderBottom: "1px solid #F1F5F9" }} />}
                </div>
              ))}

              {/* Reply composer */}
              <div style={{ background: "white", borderRadius: 14, border: "1px solid #E2E8F0", padding: 16, marginTop: 12, boxShadow: "0 1px 4px rgba(15,23,42,.06)" }}>
                <div style={{ display: "flex", gap: 12 }}>
                  <Avatar name="Me" size={32} />
                  <div style={{ flex: 1 }}>
                    <textarea
                      value={reply}
                      onChange={e => setReply(e.target.value)}
                      placeholder="Write your reply..."
                      style={{ width: "100%", minHeight: 80, border: "none", outline: "none", resize: "none", fontSize: 14, color: "#0F172A", lineHeight: 1.6, background: "transparent", boxSizing: "border-box" }}
                    />
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10, paddingTop: 10, borderTop: "1px solid #F1F5F9" }}>
                      <div style={{ display: "flex", gap: 4 }}>
                        {[
                          <svg style={{width:15,height:15}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13"/></svg>,
                          <svg style={{width:15,height:15}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>,
                        ].map((icon, idx) => (
                          <button key={idx} style={{ width: 28, height: 28, borderRadius: 6, border: "none", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#94A3B8" }}>{icon}</button>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: 1 }}>
                        <button onClick={sendReply} disabled={sending || !reply.trim()} style={{ height: 34, padding: "0 16px", borderRadius: "8px 0 0 8px", border: "none", background: sending || !reply.trim() ? "#94A3B8" : "#10B981", color: "white", fontSize: 13, fontWeight: 600, cursor: sending || !reply.trim() ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                          {sending ? <><Spinner /> Sending...</> : "Send"}
                        </button>
                        <button style={{ width: 34, height: 34, borderRadius: "0 8px 8px 0", border: "none", borderLeft: "1px solid rgba(255,255,255,0.2)", background: "#10B981", color: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                          <svg style={{ width: 11, height: 11 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── RIGHT: Context panel — 25% ── */}
      <div style={{ width: "25%", flexShrink: 0, flexGrow: 0, background: "white", overflowY: "auto", height: "100%", display: "flex", flexDirection: "column", gap: 0, boxSizing: "border-box", borderLeft: "1px solid #E2E8F0" }}>
        {openThread ? (<>
          {/* ── CONTACT ── */}
          <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid #F1F5F9" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em" }}>Contact</span>
              <button style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}>
                <svg style={{ width: 14, height: 14 }} fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>
              </button>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <Avatar name={parseName(openThread.from)} size={44} />
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", margin: "0 0 4px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {context?.lead?.name ?? parseName(openThread.from)}
                </p>
                <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 2px", display: "flex", alignItems: "center", gap: 4 }}>
                  <svg style={{ width: 11, height: 11, flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{parseEmail(openThread.from)}</span>
                </p>
                {context?.lead?.phone && (
                  <p style={{ fontSize: 12, color: "#64748B", margin: 0, display: "flex", alignItems: "center", gap: 4 }}>
                    <svg style={{ width: 11, height: 11, flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" /></svg>
                    {context.lead.phone}
                  </p>
                )}
              </div>
            </div>
            <button style={{ width: "100%", height: 34, borderRadius: 9, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
              View Contact
              <svg style={{ width: 11, height: 11 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
            </button>
          </div>

          {/* ── RELATED PROPERTY ── */}
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", position: "relative" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em" }}>Related property</span>
                {context?.property && (
                  <span style={{ fontSize: 10, background: "#ECFDF5", color: "#059669", padding: "1px 6px", borderRadius: 999, fontWeight: 600 }}>Auto-detected</span>
                )}
              </div>
              <button
                onClick={() => { setShowPropertyPicker(v => !v); setPropertySearch(""); }}
                style={{ fontSize: 11, fontWeight: 600, color: "#10B981", background: "none", border: "none", cursor: "pointer", padding: 0 }}
              >
                {context?.property ? "Change" : "+ Link"}
              </button>
            </div>

            {/* Property picker dropdown */}
            {showPropertyPicker && (
              <div style={{ marginBottom: 10, background: "#F8FAFC", borderRadius: 10, border: "1px solid #E2E8F0", overflow: "hidden" }}>
                <div style={{ padding: "8px 10px", borderBottom: "1px solid #E2E8F0" }}>
                  <input
                    autoFocus
                    value={propertySearch}
                    onChange={e => setPropertySearch(e.target.value)}
                    placeholder="Search properties..."
                    style={{ width: "100%", border: "none", outline: "none", fontSize: 12, background: "transparent", color: "#0F172A" }}
                  />
                </div>
                <div style={{ maxHeight: 180, overflowY: "auto" }}>
                  {/* Clear option */}
                  {context?.property && (
                    <button
                      onClick={() => { setContext(prev => prev ? { ...prev, property: null } : null); setShowPropertyPicker(false); }}
                      style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 12px", border: "none", background: "transparent", fontSize: 12, color: "#EF4444", cursor: "pointer" }}
                    >
                      × Remove link
                    </button>
                  )}
                  {allProperties
                    .filter(p => !propertySearch || p.name.toLowerCase().includes(propertySearch.toLowerCase()) || (p.location ?? "").toLowerCase().includes(propertySearch.toLowerCase()))
                    .map(p => (
                      <button
                        key={p.id}
                        onClick={() => { setContext(prev => prev ? { ...prev, property: p } : { lead: null, property: p }); setShowPropertyPicker(false); setPropertySearch(""); }}
                        style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", padding: "8px 12px", border: "none", background: context?.property?.id === p.id ? "#F0FDF9" : "transparent", cursor: "pointer" }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#F0FDF9"}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = context?.property?.id === p.id ? "#F0FDF9" : "transparent"}
                      >
                        <div style={{ width: 32, height: 32, borderRadius: 6, overflow: "hidden", flexShrink: 0, background: "linear-gradient(135deg,#10B981,#059669)" }}>
                          {p.image_urls?.[0]
                            ? <img src={p.image_urls[0]} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><svg style={{ width: 14, height: 14, color: "rgba(255,255,255,.7)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" /></svg></div>
                          }
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontSize: 12, fontWeight: 600, color: "#0F172A", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</p>
                          <p style={{ fontSize: 11, color: "#94A3B8", margin: 0 }}>{p.location}</p>
                        </div>
                        {context?.property?.id === p.id && <span style={{ fontSize: 10, color: "#10B981", marginLeft: "auto", flexShrink: 0 }}>✓</span>}
                      </button>
                    ))
                  }
                  {allProperties.filter(p => !propertySearch || p.name.toLowerCase().includes(propertySearch.toLowerCase()) || (p.location ?? "").toLowerCase().includes(propertySearch.toLowerCase())).length === 0 && (
                    <p style={{ fontSize: 12, color: "#94A3B8", padding: "10px 12px", margin: 0 }}>No properties found</p>
                  )}
                </div>
              </div>
            )}

            {context?.property ? (
              <>
                <div style={{ width: "100%", height: 100, borderRadius: 10, overflow: "hidden", marginBottom: 10, background: "linear-gradient(135deg,#10B981,#059669)" }}>
                  {context.property.image_urls?.[0]
                    ? <img src={context.property.image_urls[0]} alt={context.property.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><svg style={{ width: 28, height: 28, color: "rgba(255,255,255,.5)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" /></svg></div>
                  }
                </div>
                <p style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", margin: "0 0 3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{context.property.name}</p>
                <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 6px", display: "flex", alignItems: "center", gap: 3 }}>
                  <svg style={{ width: 11, height: 11 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" /></svg>
                  {context.property.location}
                </p>
                <span style={{ fontSize: 10, fontWeight: 700, background: "#ECFDF5", color: "#059669", padding: "2px 8px", borderRadius: 999 }}>{context.property.property_type}</span>
                {context.property.price && (
                  <p style={{ fontSize: 16, fontWeight: 700, color: "#10B981", margin: "8px 0 6px" }}>
                    €{Number(context.property.price).toLocaleString("en-IE")}
                  </p>
                )}
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                  {context.property.square_meters && <span style={{ fontSize: 11, color: "#64748B" }}>{context.property.square_meters} m²</span>}
                  {context.property.bedrooms != null && <span style={{ fontSize: 11, color: "#64748B" }}>{context.property.bedrooms} bd</span>}
                  {context.property.bathrooms != null && <span style={{ fontSize: 11, color: "#64748B" }}>{context.property.bathrooms} ba</span>}
                </div>
                <button style={{ width: "100%", height: 32, borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                  View Property
                  <svg style={{ width: 11, height: 11 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
                </button>
              </>
            ) : !showPropertyPicker && (
              <div style={{ background: "#F8FAFC", borderRadius: 10, padding: "14px", textAlign: "center" }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 8px" }}>
                  <svg style={{ width: 16, height: 16, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" /></svg>
                </div>
                <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 6px" }}>No property detected</p>
                <button
                  onClick={() => setShowPropertyPicker(true)}
                  style={{ fontSize: 12, fontWeight: 600, color: "#10B981", background: "none", border: "none", cursor: "pointer" }}
                >
                  + Link a property manually
                </button>
              </div>
            )}
          </div>

          {/* ── THREAD ── */}
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9" }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em" }}>Thread</span>
            <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
              {messages.slice(0, 4).map((msg, i) => (
                <div key={msg.id} style={{ display: "flex", alignItems: "flex-start", gap: 9 }}>
                  <Avatar name={parseName(msg.from)} size={28} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: "#0F172A" }}>{parseName(msg.from)}</span>
                      <span style={{ fontSize: 10, color: "#94A3B8", flexShrink: 0, marginLeft: 4 }}>{msg.date.replace(/\s*\+.*$/, "").replace(/\s*\(.*\)/, "").trim()}</span>
                    </div>
                    <p style={{ fontSize: 11, color: "#64748B", margin: "2px 0 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{msg.snippet}</p>
                  </div>
                </div>
              ))}
              {messages.length === 0 && (
                <p style={{ fontSize: 12, color: "#94A3B8" }}>{openThread.messageCount} message{openThread.messageCount !== 1 ? "s" : ""} in thread</p>
              )}
            </div>
            {messages.length > 4 && (
              <button style={{ marginTop: 10, fontSize: 12, fontWeight: 600, color: "#10B981", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                View full thread →
              </button>
            )}
          </div>

          {/* ── AI ASSISTANT ── */}
          <div style={{ padding: "16px 20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 12 }}>
              <div style={{ width: 22, height: 22, borderRadius: 7, background: "linear-gradient(135deg,#10B981,#7C3AED)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg style={{ width: 11, height: 11, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#0F172A", textTransform: "uppercase", letterSpacing: "0.06em" }}>AI Assistant</span>
            </div>
            <div style={{ background: "#F8FAFC", borderRadius: 10, border: "1px solid #E2E8F0", padding: "8px 12px", marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
              <svg style={{ width: 13, height: 13, color: "#94A3B8", flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
              <span style={{ fontSize: 12, color: "#94A3B8" }}>Ask Chipsen anything...</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {[
                { label: "Summarize this conversation", icon: "📋" },
                { label: "Draft a follow-up email", icon: "✉️" },
                { label: "Suggest next action", icon: "💡" },
                { label: "Extract key details", icon: "🔍" },
              ].map(({ label, icon }) => (
                <button key={label} style={{ width: "100%", height: 32, borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 500, color: "#475569", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, padding: "0 10px", textAlign: "left" }}>
                  <span style={{ fontSize: 13 }}>{icon}</span>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </>) : (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#CBD5E1", fontSize: 13, padding: 24, textAlign: "center" }}>
            Select a conversation to see contact details
          </div>
        )}
      </div>
    </div>
  );
}
