"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

type FocusItem = {
  id: string;
  signal_type: string;
  title: string;
  explanation: string;
  why_this_matters: string | null;
  why_now: string | null;
  framing: string | null;
  best_done_by: string | null;
  based_on: string | null;
  action_label: string;
  intent: string;
  priority: number;
  estimated_minutes: number | null;
  expires_at: string | null;
  leads: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    lead_score: number | null;
    follow_up_message: string | null;
    whatsapp_follow_up: string | null;
  };
};

// Action types that open inline workflows vs navigate
const WORKFLOW_TYPES = new Set(["review_draft", "call", "send_email"]);

// Snooze options
function snoozeUntil(option: "today" | "tomorrow" | "week"): string {
  const d = new Date();
  if (option === "today") { d.setHours(17, 0, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); }
  else if (option === "tomorrow") { d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); }
  else { d.setDate(d.getDate() + 7); d.setHours(8, 0, 0, 0); }
  return d.toISOString();
}

const ACTION_ICONS: Record<string, React.ReactNode> = {
  send_email: <svg style={{ width: 12, height: 12 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>,
  call: <svg style={{ width: 12, height: 12 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" /></svg>,
  review_draft: <svg style={{ width: 12, height: 12 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>,
  update_status: <svg style={{ width: 12, height: 12 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0" /></svg>,
};

function MoreMenu({ onSnooze, onDismiss }: { onSnooze: (opt: "today" | "tomorrow" | "week") => void; onDismiss: (reason: string) => void }) {
  const [open, setOpen] = useState(false);
  const [showDismiss, setShowDismiss] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) { setOpen(false); setShowDismiss(false); } };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button onClick={() => setOpen(v => !v)} style={{ width: 24, height: 24, borderRadius: 6, border: "1px solid #E2E8F0", background: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#94A3B8", fontSize: 13, fontWeight: 700 }}>···</button>
      {open && (
        <div style={{ position: "fixed", zIndex: 9999, background: "white", border: "1px solid #E2E8F0", borderRadius: 10, boxShadow: "0 8px 24px rgba(15,23,42,.12)", width: 200, overflow: "hidden" }}
          ref={el => {
            if (el && ref.current) {
              const rect = ref.current.getBoundingClientRect();
              el.style.top = `${rect.bottom + 6}px`;
              el.style.right = `${window.innerWidth - rect.right}px`;
            }
          }}
        >
          {!showDismiss ? (<>
            <div style={{ padding: "6px 0", borderBottom: "1px solid #F1F5F9" }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", padding: "4px 14px 2px" }}>Snooze until</p>
              {[
                { label: "Later today (17:00)", value: "today" as const },
                { label: "Tomorrow morning", value: "tomorrow" as const },
                { label: "Next week", value: "week" as const },
              ].map(opt => (
                <button key={opt.value} onClick={() => { onSnooze(opt.value); setOpen(false); }}
                  style={{ display: "block", width: "100%", padding: "8px 14px", fontSize: 13, color: "#475569", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "#F8FAFC")}
                  onMouseLeave={e => (e.currentTarget.style.background = "")}
                >{opt.label}</button>
              ))}
            </div>
            <div style={{ padding: "6px 0" }}>
              <button onClick={() => setShowDismiss(true)}
                style={{ display: "block", width: "100%", padding: "8px 14px", fontSize: 13, color: "#EF4444", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
                onMouseEnter={e => (e.currentTarget.style.background = "#FEF2F2")}
                onMouseLeave={e => (e.currentTarget.style.background = "")}
              >Dismiss…</button>
            </div>
          </>) : (
            <div style={{ padding: "8px 0" }}>
              <p style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", padding: "4px 14px 6px" }}>Why are you dismissing this?</p>
              {[
                { label: "Already handled", value: "already_handled" },
                { label: "Not relevant", value: "not_relevant" },
                { label: "Wrong recommendation", value: "wrong_recommendation" },
              ].map(r => (
                <button key={r.value} onClick={() => { onDismiss(r.value); setOpen(false); setShowDismiss(false); }}
                  style={{ display: "block", width: "100%", padding: "8px 14px", fontSize: 13, color: "#475569", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "#F8FAFC")}
                  onMouseLeave={e => (e.currentTarget.style.background = "")}
                >{r.label}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Inline workflow: review_draft ──────────────────────────────────────────────
function FocusEmailWorkflow({
  item,
  onDone,
  onCancel,
}: {
  item: FocusItem;
  onDone: (celebrationMsg: string) => void;
  onCancel: () => void;
}) {
  const [draftBody, setDraftBody] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setDraftBody(item.leads.follow_up_message ?? "");
  }, [item.id, item.leads.follow_up_message]);

  async function handleSend() {
    setSending(true);
    await fetch("/api/inbox/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: item.leads.email,
        subject: `Following up on our viewing`,
        body: draftBody,
      }),
    });
    setSending(false);
    onDone(`Great. ${item.leads.name.split(" ")[0]} has received your follow-up.`);
  }

  return (
    <div style={{ borderTop: "1px solid #F1F5F9", marginTop: 12, paddingTop: 12 }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 8px" }}>
        Follow-up email ready to send
      </p>
      <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: "12px 14px", marginBottom: 10 }}>
        <p style={{ fontSize: 11, color: "#94A3B8", margin: "0 0 4px" }}>To: {item.leads.email}</p>
        <textarea
          value={draftBody}
          onChange={e => setDraftBody(e.target.value)}
          style={{ width: "100%", minHeight: 100, border: "none", outline: "none", resize: "vertical", fontSize: 12, color: "#0F172A", lineHeight: 1.7, background: "transparent", fontFamily: "inherit", boxSizing: "border-box" }}
        />
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={handleSend}
          disabled={sending}
          style={{ height: 30, padding: "0 14px", borderRadius: 8, border: "none", background: sending ? "#94A3B8" : "#10B981", color: "white", fontSize: 12, fontWeight: 600, cursor: sending ? "not-allowed" : "pointer" }}
        >
          {sending ? "Sending..." : "Send email"}
        </button>
        <button
          onClick={onCancel}
          style={{ height: 30, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, color: "#475569", cursor: "pointer" }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Inline workflow: call ──────────────────────────────────────────────────────
function FocusCallWorkflow({
  item,
  onDone,
  onCancel,
}: {
  item: FocusItem;
  onDone: (celebrationMsg: string) => void;
  onCancel: () => void;
}) {
  return (
    <div style={{ borderTop: "1px solid #F1F5F9", marginTop: 12, paddingTop: 12 }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 10px" }}>
        Phone number
      </p>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <p style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: 0 }}>{item.leads.phone ?? "No number on file"}</p>
        {item.leads.phone && (
          <button
            onClick={() => navigator.clipboard.writeText(item.leads.phone!)}
            style={{ height: 28, padding: "0 10px", borderRadius: 7, border: "1px solid #E2E8F0", background: "white", fontSize: 11, fontWeight: 600, color: "#475569", cursor: "pointer" }}
          >
            Copy
          </button>
        )}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={() => onDone(`Call with ${item.leads.name.split(" ")[0]} logged.`)}
          style={{ height: 30, padding: "0 14px", borderRadius: 8, border: "none", background: "#10B981", color: "white", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
        >
          Mark as called
        </button>
        <button
          onClick={onCancel}
          style={{ height: 30, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, color: "#475569", cursor: "pointer" }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Inline workflow: send_email (blank compose) ────────────────────────────────
function FocusComposeWorkflow({
  item,
  onDone,
  onCancel,
}: {
  item: FocusItem;
  onDone: (celebrationMsg: string) => void;
  onCancel: () => void;
}) {
  const [subject, setSubject] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSend() {
    setSending(true);
    await fetch("/api/inbox/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: item.leads.email,
        subject,
        body: draftBody,
      }),
    });
    setSending(false);
    onDone(`Great. ${item.leads.name.split(" ")[0]} has received your email.`);
  }

  return (
    <div style={{ borderTop: "1px solid #F1F5F9", marginTop: 12, paddingTop: 12 }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 8px" }}>
        New email
      </p>
      <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: "12px 14px", marginBottom: 10 }}>
        <p style={{ fontSize: 11, color: "#94A3B8", margin: "0 0 6px" }}>To: {item.leads.email}</p>
        <input
          type="text"
          placeholder="Subject"
          value={subject}
          onChange={e => setSubject(e.target.value)}
          style={{ width: "100%", border: "none", borderBottom: "1px solid #E2E8F0", outline: "none", fontSize: 12, color: "#0F172A", background: "transparent", fontFamily: "inherit", padding: "0 0 6px", marginBottom: 8, boxSizing: "border-box" }}
        />
        <textarea
          placeholder="Write your message…"
          value={draftBody}
          onChange={e => setDraftBody(e.target.value)}
          style={{ width: "100%", minHeight: 100, border: "none", outline: "none", resize: "vertical", fontSize: 12, color: "#0F172A", lineHeight: 1.7, background: "transparent", fontFamily: "inherit", boxSizing: "border-box" }}
        />
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={handleSend}
          disabled={sending}
          style={{ height: 30, padding: "0 14px", borderRadius: 8, border: "none", background: sending ? "#94A3B8" : "#10B981", color: "white", fontSize: 12, fontWeight: 600, cursor: sending ? "not-allowed" : "pointer" }}
        >
          {sending ? "Sending..." : "Send email"}
        </button>
        <button
          onClick={onCancel}
          style={{ height: 30, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, color: "#475569", cursor: "pointer" }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Main panel ─────────────────────────────────────────────────────────────────
export default function FocusPanel({ userName }: { userName?: string }) {
  const router = useRouter();
  const [items, setItems] = useState<FocusItem[]>([]);
  const [positive, setPositive] = useState<{ title: string; body: string; type: string } | null>(null);
  const [loading, setLoading] = useState(true);

  // "Why this matters" expansion (existing)
  const [expanded, setExpanded] = useState<string | null>(null);

  // Which card has an active inline workflow
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [celebrated, setCelebrated] = useState<{ id: string; message: string } | null>(null);
  const [transition, setTransition] = useState(false);

  // Undo toast state
  const [undoItem, setUndoItem] = useState<{
    id: string;
    item: FocusItem;
    timer: ReturnType<typeof setTimeout>;
    celebrationMsg: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/focus").then(r => r.json()).then(d => {
      setItems(d.items ?? []);
      setPositive(d.positive ?? null);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  // Clear undo timer on unmount
  useEffect(() => {
    return () => {
      if (undoItem) clearTimeout(undoItem.timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function act(id: string, action: string, extra?: Record<string, string>, celebrationMsg?: string) {
    if (action === "done") {
      // Visually remove immediately
      const remaining = items.filter(i => i.id !== id);
      const itemToUndo = items.find(i => i.id === id)!;
      const hasNext = remaining.length > 0;

      setItems(remaining);

      // Clear any previous undo timer
      if (undoItem) clearTimeout(undoItem.timer);

      // Show celebration banner
      if (celebrationMsg) {
        setCelebrated({ id, message: celebrationMsg });
        setTimeout(() => {
          setCelebrated(null);
          if (hasNext) {
            setTransition(true);
            setTimeout(() => setTransition(false), 2200);
          }
        }, 1600);
      }

      // Start 10-second undo window
      const timer = setTimeout(async () => {
        setUndoItem(null);
        await fetch("/api/focus", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, action: "done" }),
        });
      }, 10000);

      setUndoItem({ id, item: itemToUndo, timer, celebrationMsg: celebrationMsg ?? "" });
      return;
    }

    // snooze / dismiss — immediate, no undo
    const remaining = items.filter(i => i.id !== id);
    setItems(remaining);

    fetch("/api/focus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, ...extra }),
    });
  }

  function handleUndo() {
    if (!undoItem) return;
    clearTimeout(undoItem.timer);
    setCelebrated(null);
    setItems(prev => {
      // Re-insert at original position by id order (append to front if not found)
      const exists = prev.some(i => i.id === undoItem.id);
      if (exists) return prev;
      return [undoItem.item, ...prev];
    });
    setUndoItem(null);
  }

  function celebrationMessage(item: FocusItem): string {
    const name = item.leads?.name?.split(" ")[0] ?? "them";
    const msgs: Record<string, string> = {
      no_followup_after_viewing: `Nice. ${name} will hear from you soon.`,
      new_lead_no_contact: `Great — first contact made with ${name}.`,
      going_cold: `Good. ${name} is back on your radar.`,
      appointment_soon: `You're prepared. Good luck with the viewing.`,
      high_score_stalled: `Done. Keep that momentum going.`,
    };
    return msgs[item.signal_type] ?? "Done. Moving on.";
  }

  function handlePrimaryAction(item: FocusItem) {
    if (WORKFLOW_TYPES.has(item.intent)) {
      // Toggle inline workflow
      setExpandedId(prev => (prev === item.id ? null : item.id));
    } else {
      // Open the conversation — everything needed to act is already there
      router.push(`/conversations/${item.leads.id}`);
    }
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const first = userName?.split(" ")[0] ?? "";

  if (loading) {
    return (
      <div>
        <div style={{ marginBottom: 16 }}>
          <div style={{ height: 20, width: 200, background: "#F1F5F9", borderRadius: 6, marginBottom: 6 }} />
          <div style={{ height: 14, width: 280, background: "#F8FAFC", borderRadius: 4 }} />
        </div>
        {[1, 2].map(i => <div key={i} style={{ height: 96, background: "#F8FAFC", borderRadius: 12, border: "1px solid #E2E8F0", marginBottom: 10 }} />)}
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", margin: "0 0 3px" }}>
          {greeting}{first ? `, ${first}` : ""}.
        </h2>
        <p style={{ fontSize: 12, color: "#64748B", margin: 0 }}>
          {items.length === 0
            ? "Nothing needs your attention right now."
            : `If I were you, I'd focus on ${items.length === 1 ? "this first" : `these ${items.length} things first`}.`}
        </p>
      </div>

      {/* Items */}
      {items.length === 0 && !undoItem ? (
        <div style={{ background: positive?.type === "momentum" ? "linear-gradient(135deg,#F0FDF9,#ECFDF5)" : "white", border: `1px solid ${positive?.type === "momentum" ? "#A7F3D0" : "#E2E8F0"}`, borderRadius: 14, padding: "18px 20px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "#10B981", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg style={{ width: 18, height: 18, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, color: "#059669", margin: "0 0 4px" }}>
                {positive?.title ?? "All clear"}
              </p>
              <p style={{ fontSize: 12, color: "#475569", margin: 0, lineHeight: 1.6 }}>
                {positive?.body ?? "Nothing needs your attention right now. Check back later or review your upcoming appointments."}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {/* Transition banner — shown briefly after completing an item */}
          {transition && (
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "10px 14px", background: "#F0FDF9",
              border: "1px solid #A7F3D0", borderRadius: 10,
              fontSize: 12, fontWeight: 600, color: "#059669",
              animation: "fadeIn 0.3s ease",
            }}>
              <svg style={{ width: 14, height: 14 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              Great. Here&apos;s what I&apos;d look at next.
            </div>
          )}
          <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:translateY(0)}}`}</style>

          {items.map((item, idx) => {
            const isFirst = idx === 0;
            const isDetailsExpanded = expanded === item.id;
            const isWorkflowExpanded = expandedId === item.id;
            const isCelebrating = celebrated?.id === item.id;
            const isOverdue = item.expires_at && new Date(item.expires_at) < new Date();

            if (isCelebrating) {
              return (
                <div key={item.id} style={{ background: "#F0FDF9", border: "1px solid #A7F3D0", borderRadius: 14, padding: "16px 18px", display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#10B981", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg style={{ width: 14, height: 14, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 600, color: "#059669", margin: 0 }}>{celebrated.message}</p>
                </div>
              );
            }

            // Card border/shadow — elevated when workflow is open
            const cardBorder = isWorkflowExpanded
              ? "1.5px solid #10B981"
              : isFirst
              ? "1px solid #A7F3D0"
              : "1px solid #E2E8F0";
            const cardShadow = isWorkflowExpanded
              ? "0 4px 20px rgba(16,185,129,.10)"
              : isFirst
              ? "0 2px 12px rgba(16,185,129,.08)"
              : "none";

            return (
              <div key={item.id} style={{ background: "white", border: cardBorder, borderRadius: 14, padding: "14px 16px", boxShadow: cardShadow }}>
                {/* Top row: title + time + menu */}
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, flex: 1, minWidth: 0 }}>
                    <div style={{ width: 7, height: 7, borderRadius: "50%", background: item.priority === 1 ? "#EF4444" : "#F59E0B", flexShrink: 0, marginTop: 1 }} />
                    <p style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                    {item.estimated_minutes && (
                      <span style={{ fontSize: 10, fontWeight: 600, color: "#94A3B8", background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 999, padding: "2px 7px", whiteSpace: "nowrap" }}>
                        {item.estimated_minutes} min
                      </span>
                    )}
                    <MoreMenu
                      onSnooze={(opt) => act(item.id, "snooze", { snoozeUntil: snoozeUntil(opt) })}
                      onDismiss={(reason) => act(item.id, "dismiss", { reason })}
                    />
                  </div>
                </div>

                {/* Explanation */}
                <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 6px", lineHeight: 1.5, paddingLeft: 14 }}>{item.explanation}</p>

                {/* Why now — time-specific reason */}
                {item.why_now && (
                  <p style={{ fontSize: 11, color: "#94A3B8", margin: "0 0 8px", paddingLeft: 14, fontStyle: "italic", lineHeight: 1.5 }}>{item.why_now}</p>
                )}

                {/* Urgency / overdue */}
                {(item.best_done_by || isOverdue) && (
                  <div style={{ paddingLeft: 14, marginBottom: 8 }}>
                    {isOverdue ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, color: "#D97706", background: "#FFF7ED", border: "1px solid #FDE68A", borderRadius: 6, padding: "2px 8px" }}>
                        ⚠️ The window for this is closing
                      </span>
                    ) : (
                      <span style={{ fontSize: 11, color: "#94A3B8" }}>
                        Best done: <span style={{ color: "#475569", fontWeight: 600 }}>{item.best_done_by}</span>
                      </span>
                    )}
                  </div>
                )}

                {/* Why this matters — expandable */}
                {item.why_this_matters && (
                  <div style={{ paddingLeft: 14, marginBottom: 10 }}>
                    <button onClick={() => setExpanded(isDetailsExpanded ? null : item.id)}
                      style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, color: "#10B981", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                      <svg style={{ width: 11, height: 11, transform: isDetailsExpanded ? "rotate(90deg)" : "none", transition: "transform 150ms" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                      Why this matters
                    </button>
                    {isDetailsExpanded && (
                      <p style={{ fontSize: 11, color: "#475569", margin: "6px 0 0", lineHeight: 1.6, background: "#F8FAFC", borderRadius: 8, padding: "8px 10px", border: "1px solid #F1F5F9" }}>
                        {item.why_this_matters}
                      </p>
                    )}
                  </div>
                )}

                {/* Framing label — varies by rule type */}
                {item.framing && (
                  <p style={{ fontSize: 11, fontWeight: 700, color: "#64748B", margin: "0 0 6px", paddingLeft: 14, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    {item.framing}
                  </p>
                )}

                {/* Actions */}
                <div style={{ display: "flex", gap: 6, paddingLeft: 14, marginBottom: item.based_on ? 10 : 0 }}>
                  {/* Primary action button */}
                  <button
                    onClick={() => handlePrimaryAction(item)}
                    style={{ display: "flex", alignItems: "center", gap: 5, height: 30, padding: "0 12px", borderRadius: 8, border: "none", background: "#10B981", color: "white", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "#059669")}
                    onMouseLeave={e => (e.currentTarget.style.background = "#10B981")}
                  >
                    {ACTION_ICONS[item.intent]}
                    {item.action_label}
                  </button>
                  <button onClick={() => act(item.id, "snooze", { snoozeUntil: snoozeUntil("tomorrow") })}
                    style={{ height: 30, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 500, color: "#475569", cursor: "pointer" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "#F8FAFC")}
                    onMouseLeave={e => (e.currentTarget.style.background = "white")}
                  >Later</button>
                  <button onClick={() => act(item.id, "done", undefined, celebrationMessage(item))}
                    style={{ height: 30, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 500, color: "#10B981", cursor: "pointer" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "#F0FDF9")}
                    onMouseLeave={e => (e.currentTarget.style.background = "white")}
                  >Done</button>
                </div>

                {/* Inline workflow — renders below action buttons when expanded */}
                {isWorkflowExpanded && item.intent === "review_draft" && (
                  <FocusEmailWorkflow
                    item={item}
                    onDone={(msg) => {
                      setExpandedId(null);
                      act(item.id, "done", undefined, msg);
                    }}
                    onCancel={() => setExpandedId(null)}
                  />
                )}
                {isWorkflowExpanded && item.intent === "call" && (
                  <FocusCallWorkflow
                    item={item}
                    onDone={(msg) => {
                      setExpandedId(null);
                      act(item.id, "done", undefined, msg);
                    }}
                    onCancel={() => setExpandedId(null)}
                  />
                )}
                {isWorkflowExpanded && item.intent === "send_email" && (
                  <FocusComposeWorkflow
                    item={item}
                    onDone={(msg) => {
                      setExpandedId(null);
                      act(item.id, "done", undefined, msg);
                    }}
                    onCancel={() => setExpandedId(null)}
                  />
                )}

                {/* Confidence builder */}
                {item.based_on && (
                  <p style={{ fontSize: 10, color: "#94A3B8", margin: 0, paddingLeft: 14, fontStyle: "italic" }}>{item.based_on}</p>
                )}
              </div>
            );
          })}

          {/* Undo toast */}
          {undoItem && (
            <div style={{ position: "sticky", bottom: 0, background: "#0F172A", borderRadius: 10, padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 8 }}>
              <p style={{ fontSize: 12, color: "rgba(255,255,255,.85)", margin: 0 }}>✓ Marked as done</p>
              <button onClick={handleUndo} style={{ fontSize: 12, fontWeight: 700, color: "#10B981", background: "none", border: "none", cursor: "pointer" }}>Undo</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
