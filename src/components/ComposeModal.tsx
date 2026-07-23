"use client";

import { useState, useRef, useEffect } from "react";

type Recipient = { name: string; email: string };

const TEMPLATES = [
  {
    label: "Viewing confirmation",
    subject: "Viewing appointment confirmation",
    body: `Hi {name},

Thank you for confirming the viewing appointment.

I'm happy to confirm that we will meet at the property on:

📅 {date}
🕒 {time} (30 minutes)

The address of the property is:
{property_address}

If you have any questions in the meantime, please feel free to reach out.

Kind regards,
{agent}`,
  },
  {
    label: "Follow-up after viewing",
    subject: "Follow-up — {property}",
    body: `Hi {name},

Thank you for visiting the property yesterday. It was a pleasure showing you around.

I wanted to follow up and see what your thoughts were. If you have any questions about the property or would like to arrange a second viewing, I'm happy to help.

Please don't hesitate to reach out.

Kind regards,
{agent}`,
  },
  {
    label: "Offer received",
    subject: "Offer received — {property}",
    body: `Hi {name},

I'm pleased to let you know that we have received your offer for the property.

We will review it with the seller and come back to you as soon as possible.

Thank you for your interest.

Kind regards,
{agent}`,
  },
  {
    label: "New property match",
    subject: "New property that matches your search",
    body: `Hi {name},

I have found a property that I think matches what you are looking for.

I would love to tell you more about it and arrange a viewing at your convenience.

Would you be available this week for a quick call or visit?

Kind regards,
{agent}`,
  },
];

export default function ComposeModal({
  onClose,
  initialTo = "",
  initialSubject = "",
  initialBody = "",
  threadId,
}: {
  onClose: () => void;
  initialTo?: string;
  initialSubject?: string;
  initialBody?: string;
  threadId?: string;
}) {
  const [toInput, setToInput] = useState("");
  const [recipients, setRecipients] = useState<Recipient[]>(
    initialTo ? [{ name: initialTo.split("<")[0].trim() || initialTo, email: initialTo.replace(/.*<(.+)>/, "$1") || initialTo }] : []
  );
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [showCC, setShowCC] = useState(false);
  const [cc, setCc] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);
  const [sending, setSending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-save indicator
  useEffect(() => {
    if (!body && !subject) return;
    setSaved(false);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => setSaved(true), 1200);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [body, subject]);

  function addRecipient(value: string) {
    const email = value.trim().replace(/.*<(.+)>/, "$1") || value.trim();
    const name = value.includes("<") ? value.split("<")[0].trim() : email;
    if (email && !recipients.find(r => r.email === email)) {
      setRecipients(prev => [...prev, { name, email }]);
    }
    setToInput("");
  }

  function removeRecipient(email: string) {
    setRecipients(prev => prev.filter(r => r.email !== email));
  }

  function handleToKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if ((e.key === "Enter" || e.key === "," || e.key === "Tab") && toInput.trim()) {
      e.preventDefault();
      addRecipient(toInput);
    }
    if (e.key === "Backspace" && !toInput && recipients.length > 0) {
      setRecipients(prev => prev.slice(0, -1));
    }
  }

  function applyTemplate(template: typeof TEMPLATES[0]) {
    setSubject(template.subject);
    setBody(template.body);
    setShowTemplates(false);
    bodyRef.current?.focus();
  }

  async function generateAiEmail() {
    if (!recipients.length) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/generate-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientName: recipients[0]?.name,
          recipientEmail: recipients[0]?.email,
          subject: subject || "Follow-up",
          context: "Real estate agent writing a professional follow-up email",
        }),
      });
      const data = await res.json();
      if (data.message) setBody(data.message);
    } catch {
      // fallback
    }
    setAiLoading(false);
  }

  async function handleSend() {
    if (!recipients.length || !body.trim()) return;
    setSending(true);
    try {
      await fetch("/api/inbox/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipients.map(r => r.name !== r.email ? `${r.name} <${r.email}>` : r.email).join(", "),
          subject: subject || "(no subject)",
          body,
          threadId: threadId ?? undefined,
        }),
      });
      onClose();
    } catch {
      setSending(false);
    }
  }

  if (minimized) {
    return (
      <div
        onClick={() => setMinimized(false)}
        style={{ position: "fixed", bottom: 0, right: 32, width: 280, background: "#0F172A", borderRadius: "12px 12px 0 0", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", zIndex: 100, boxShadow: "0 -4px 24px rgba(15,23,42,.15)" }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: "white" }}>New message</span>
        <div style={{ display: "flex", gap: 6 }}>
          <svg style={{ width: 14, height: 14, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" /></svg>
          <svg onClick={e => { e.stopPropagation(); onClose(); }} style={{ width: 14, height: 14, color: "#94A3B8", cursor: "pointer" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.25)", backdropFilter: "blur(2px)", zIndex: 90 }} />

      {/* Modal */}
      <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: 620, maxHeight: "85vh", background: "white", borderRadius: 20, boxShadow: "0 24px 60px rgba(15,23,42,.18)", zIndex: 100, display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px 14px", borderBottom: "1px solid #F1F5F9" }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: 0 }}>New message</h2>
          <div style={{ display: "flex", gap: 4 }}>
            {[
              { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15"/></svg>, action: () => setMinimized(true), title: "Minimize" },
              { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"/></svg>, action: () => {}, title: "Expand" },
              { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>, action: onClose, title: "Close" },
            ].map((btn, i) => (
              <button key={i} onClick={btn.action} title={btn.title} style={{ width: 28, height: 28, borderRadius: 7, border: "none", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#64748B" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#F1F5F9"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
              >{btn.icon}</button>
            ))}
          </div>
        </div>

        {/* To field */}
        <div style={{ display: "flex", alignItems: "center", padding: "10px 20px", borderBottom: "1px solid #F1F5F9", gap: 8, flexWrap: "wrap", minHeight: 48 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#64748B", flexShrink: 0 }}>To</span>
          <div style={{ display: "flex", flex: 1, flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            {recipients.map(r => (
              <span key={r.email} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#F0FDF9", border: "1px solid #A7F3D0", color: "#065F46", borderRadius: 999, padding: "3px 10px", fontSize: 13, fontWeight: 500 }}>
                <span style={{ fontWeight: 600 }}>{r.name}</span>
                <span style={{ fontSize: 11, opacity: 0.7 }}>{r.email}</span>
                <button onClick={() => removeRecipient(r.email)} style={{ background: "none", border: "none", cursor: "pointer", color: "#10B981", display: "flex", padding: 0, marginLeft: 2 }}>
                  <svg style={{ width: 12, height: 12 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </span>
            ))}
            <input
              value={toInput}
              onChange={e => setToInput(e.target.value)}
              onKeyDown={handleToKeyDown}
              onBlur={() => { if (toInput.trim()) addRecipient(toInput); }}
              placeholder={recipients.length === 0 ? "Recipient email address..." : ""}
              style={{ flex: 1, minWidth: 160, border: "none", outline: "none", fontSize: 13, color: "#0F172A", background: "transparent" }}
            />
          </div>
          <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
            <button onClick={() => setShowCC(v => !v)} style={{ fontSize: 12, fontWeight: 600, color: showCC ? "#10B981" : "#94A3B8", background: "none", border: "none", cursor: "pointer" }}>CC</button>
            <button style={{ fontSize: 12, fontWeight: 600, color: "#94A3B8", background: "none", border: "none", cursor: "pointer" }}>BCC</button>
          </div>
        </div>

        {/* CC field */}
        {showCC && (
          <div style={{ display: "flex", alignItems: "center", padding: "8px 20px", borderBottom: "1px solid #F1F5F9", gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#64748B" }}>CC</span>
            <input value={cc} onChange={e => setCc(e.target.value)} placeholder="CC recipients..." style={{ flex: 1, border: "none", outline: "none", fontSize: 13, color: "#0F172A" }} />
          </div>
        )}

        {/* Subject */}
        <div style={{ display: "flex", alignItems: "center", padding: "10px 20px", borderBottom: "1px solid #F1F5F9", gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#64748B" }}>Subject</span>
          <input
            value={subject}
            onChange={e => setSubject(e.target.value)}
            placeholder="Email subject..."
            style={{ flex: 1, border: "none", outline: "none", fontSize: 13, color: "#0F172A", fontWeight: 500 }}
          />
        </div>

        {/* Toolbar */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 20px", borderBottom: "1px solid #F1F5F9", flexWrap: "wrap" }}>
          {/* Templates */}
          <div style={{ position: "relative" }}>
            <button
              onClick={() => setShowTemplates(v => !v)}
              style={{ display: "flex", alignItems: "center", gap: 6, height: 30, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer" }}
            >
              <svg style={{ width: 13, height: 13 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
              Templates
              <svg style={{ width: 10, height: 10 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
            </button>
            {showTemplates && (
              <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, background: "white", border: "1px solid #E2E8F0", borderRadius: 12, boxShadow: "0 8px 24px rgba(15,23,42,.10)", zIndex: 10, minWidth: 220, padding: 6 }}>
                {TEMPLATES.map(t => (
                  <button
                    key={t.label}
                    onClick={() => applyTemplate(t)}
                    style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 12px", borderRadius: 8, border: "none", background: "transparent", fontSize: 13, color: "#0F172A", cursor: "pointer" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#F8FAFC"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* AI Assist */}
          <button
            onClick={generateAiEmail}
            disabled={aiLoading}
            style={{ display: "flex", alignItems: "center", gap: 6, height: 30, padding: "0 12px", borderRadius: 8, border: "1px solid #A7F3D0", background: "#F0FDF9", fontSize: 12, fontWeight: 600, color: "#059669", cursor: "pointer" }}
          >
            <svg style={{ width: 13, height: 13 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
            {aiLoading ? "Writing..." : "AI Assist"}
          </button>

          {/* Variables */}
          <button style={{ display: "flex", alignItems: "center", gap: 6, height: 30, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer" }}>
            <svg style={{ width: 13, height: 13 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" /></svg>
            Variables
            <svg style={{ width: 10, height: 10 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <textarea
            ref={bodyRef}
            value={body}
            onChange={e => setBody(e.target.value)}
            placeholder="Write your message..."
            style={{ flex: 1, border: "none", outline: "none", resize: "none", fontSize: 14, color: "#334155", lineHeight: 1.8, padding: "16px 20px", background: "transparent", minHeight: 220, fontFamily: "inherit" }}
          />
        </div>

        {/* Bottom toolbar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderTop: "1px solid #F1F5F9" }}>
          <div style={{ display: "flex", gap: 2 }}>
            {[
              { icon: <b style={{ fontSize: 13 }}>B</b>, action: () => { const s = bodyRef.current; if (!s) return; const sel = s.value.substring(s.selectionStart, s.selectionEnd); const pre = s.value.substring(0, s.selectionStart); const post = s.value.substring(s.selectionEnd); setBody(pre + `**${sel}**` + post); } },
              { icon: <i style={{ fontSize: 13 }}>I</i>, action: () => {} },
              { icon: <u style={{ fontSize: 13 }}>U</u>, action: () => {} },
              { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"/></svg>, action: () => {} },
              { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"/></svg>, action: () => {} },
              { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>, action: () => {} },
              { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32"/></svg>, action: () => {} },
              { icon: <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM12.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM18.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"/></svg>, action: () => {} },
            ].map((btn, i) => (
              <button key={i} onClick={btn.action} style={{ width: 30, height: 30, borderRadius: 7, border: "none", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#64748B" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#F8FAFC"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
              >{btn.icon}</button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {saved && body && (
              <span style={{ fontSize: 12, color: "#94A3B8", display: "flex", alignItems: "center", gap: 4 }}>
                <svg style={{ width: 12, height: 12 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                Saved
              </span>
            )}
            <div style={{ display: "flex", gap: 1 }}>
              <button
                onClick={handleSend}
                disabled={sending || !recipients.length || !body.trim()}
                style={{ height: 36, padding: "0 18px", borderRadius: "9px 0 0 9px", border: "none", background: sending || !recipients.length || !body.trim() ? "#94A3B8" : "#10B981", color: "white", fontSize: 13, fontWeight: 600, cursor: sending || !recipients.length || !body.trim() ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 6, transition: "background 150ms" }}
              >
                {sending ? "Sending..." : "Send message"}
              </button>
              <button style={{ width: 36, height: 36, borderRadius: "0 9px 9px 0", border: "none", borderLeft: "1px solid rgba(255,255,255,0.25)", background: "#10B981", color: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                <svg style={{ width: 11, height: 11 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Close templates dropdown when clicking outside */}
      {showTemplates && <div onClick={() => setShowTemplates(false)} style={{ position: "fixed", inset: 0, zIndex: 9 }} />}
    </>
  );
}
