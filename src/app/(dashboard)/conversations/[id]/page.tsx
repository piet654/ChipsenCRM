import { getLeadById } from "@/lib/data/leads";
import { getLeadActivity } from "@/lib/data/leadActivity";
import { getAppointmentsForLead } from "@/lib/data/appointments";
import { notFound } from "next/navigation";
import RelationshipSummaryButton from "@/components/RelationshipSummaryButton";
import GenerateFollowupButton from "@/components/GenerateFollowupButton";
import ConversationTimeline, { type TimelineEvent } from "@/components/ConversationTimeline";

// ── Relationship Health ────────────────────────────────────────────────────────
function relationshipHealth(events: TimelineEvent[]): { status: string; description: string; color: string; dot: string } {
  const meaningful = new Set(["email_sent", "email", "appointment_completed", "appointment_scheduled", "whatsapp_sent", "call_logged", "note_added"]);
  const last = events.find(e => meaningful.has(e.type));
  if (!last) return { status: "No contact yet", description: "No meaningful interaction recorded.", color: "#94A3B8", dot: "#E2E8F0" };

  const days = Math.round((Date.now() - new Date(last.date).getTime()) / 86400000);
  const recentCount = events.filter(e => meaningful.has(e.type) && new Date(e.date).getTime() > Date.now() - 14 * 86400000).length;

  if (days === 0 && recentCount >= 2) return { status: "Strong", description: "Multiple interactions today.", color: "#059669", dot: "#10B981" };
  if (days <= 1 && recentCount >= 3) return { status: "Strong", description: "Very active — several recent conversations.", color: "#059669", dot: "#10B981" };
  if (days <= 2) return { status: "Active", description: `Last meaningful interaction ${days === 0 ? "today" : "yesterday"}.`, color: "#10B981", dot: "#10B981" };
  if (days <= 7) return { status: "Warm", description: `${days} days since last contact.`, color: "#D97706", dot: "#F59E0B" };
  if (days <= 14) return { status: "Cooling off", description: `No conversation in ${days} days.`, color: "#F97316", dot: "#F97316" };
  return { status: "Cold", description: `No contact in ${days} days — worth a check-in.`, color: "#DC2626", dot: "#EF4444" };
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function dayLabel(d: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const eventDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = Math.round((today.getTime() - eventDay.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return d.toLocaleDateString("en-IE", { weekday: "long" });
  return d.toLocaleDateString("en-IE", { day: "numeric", month: "long" });
}

// Contextual label for the edit button based on what's missing
function editButtonLabel(lead: Record<string, unknown>): string {
  if (!lead.timeline && !lead.financing && !lead.budget) return "Complete profile";
  if (!lead.timeline) return "Add timeline";
  if (!lead.financing) return "Add financing";
  if (!lead.budget) return "Add budget";
  if (!lead.phone) return "Add phone";
  return "Edit details";
}

function statusColors(s: string) {
  switch (s?.toLowerCase()) {
    case "won":                return { bg: "#DCFCE7", color: "#16A34A" };
    case "lost":               return { bg: "#FEE2E2", color: "#DC2626" };
    case "appointment booked": return { bg: "#DBEAFE", color: "#1D4ED8" };
    case "contacted":          return { bg: "#FEF3C7", color: "#D97706" };
    default:                   return { bg: "#F1F5F9", color: "#475569" };
  }
}

// ── Page ───────────────────────────────────────────────────────────────────────
export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [lead, activity, appointments] = await Promise.all([
    getLeadById(id),
    getLeadActivity(id),
    getAppointmentsForLead(id),
  ]);
  const focusItems: Record<string, any>[] = [];

  if (!lead) notFound();

  // Build timeline
  const events: TimelineEvent[] = [
    ...(activity ?? []).map(a => ({
      id: `a-${a.id}`,
      date: a.created_at as string,
      type: a.type as string,
      title: a.title as string,
      detail: (a.detail as string) ?? "",
    })),
    ...(appointments ?? []).map(a => ({
      id: `appt-${a.id}`,
      date: a.scheduled_at as string,
      type: a.status === "completed" ? "appointment_completed"
          : a.status === "cancelled" ? "appointment_cancelled"
          : "appointment_scheduled",
      title: (a.title as string) ?? "Appointment",
      detail: (a.description as string) ?? "",
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Last meaningful contact
  const meaningful = new Set(["email_sent", "email", "appointment_completed", "appointment_scheduled", "whatsapp_sent", "call_logged", "note_added"]);
  const lastMeaningful = events.find(e => meaningful.has(e.type));

  // Upcoming appointments
  const upcoming = (appointments ?? []).filter(a =>
    a.status === "scheduled" && new Date(a.scheduled_at as string).getTime() > Date.now()
  );

  // Relationship health
  const health = relationshipHealth(events);

  // Briefing — supports new string format and legacy bullet array
  const rawSummary = lead.relationship_summary;
  const briefing: string | null = typeof rawSummary === "string" && rawSummary.trim()
    ? rawSummary
    : Array.isArray(rawSummary) && rawSummary.length > 0
    ? (rawSummary as string[]).join(" ")
    : null;

  // Pinned facts from lead profile
  const facts = [
    lead.budget      && { label: "Budget",     value: lead.budget },
    lead.timeline    && { label: "Timeline",   value: lead.timeline },
    lead.financing   && { label: "Financing",  value: lead.financing },
    lead.property    && { label: "Property",   value: lead.property },
    lead.lead_source && { label: "Source",     value: lead.lead_source },
  ].filter(Boolean) as { label: string; value: string }[];

  const focusItem = focusItems?.[0] ?? null;
  const editLabel = editButtonLabel(lead as Record<string, unknown>);
  const ss = statusColors(lead.status);

  return (
    <main style={{ background: "#F8FAFC", minHeight: "100vh" }}>

      {/* ── Header ── */}
      <div style={{ background: "#FFFFFF", borderBottom: "1px solid #E2E8F0", padding: "16px 40px 20px" }}>
        <a href="/conversations" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "#64748B", textDecoration: "none", fontWeight: 500, marginBottom: 14 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Conversations
        </a>

        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* Avatar with health dot */}
            <div style={{ position: "relative", flexShrink: 0 }}>
              <div style={{ width: 46, height: 46, borderRadius: "50%", background: "#0F172A", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 700, color: "white" }}>
                {lead.name.charAt(0).toUpperCase()}
              </div>
              <div style={{ position: "absolute", bottom: 1, right: 1, width: 11, height: 11, borderRadius: "50%", background: health.dot, border: "2px solid white" }} />
            </div>

            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0F172A", margin: "0 0 5px" }}>{lead.name}</h1>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: ss.color, background: ss.bg, padding: "2px 8px", borderRadius: 99 }}>{lead.status}</span>
                {lead.phone && <span style={{ fontSize: 12, color: "#64748B" }}>{lead.phone}</span>}
                {lead.email && <span style={{ fontSize: 12, color: "#64748B" }}>{lead.email}</span>}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                {lastMeaningful && (
                  <span style={{ fontSize: 12, color: "#64748B" }}>
                    <span style={{ color: "#94A3B8" }}>Last contact</span>
                    {" · "}
                    <span style={{ fontWeight: 600, color: "#475569" }}>{dayLabel(new Date(lastMeaningful.date))} — {lastMeaningful.title}</span>
                  </span>
                )}
                <span style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: health.dot, display: "inline-block", flexShrink: 0 }} />
                  <span style={{ fontWeight: 600, color: health.color }}>{health.status}</span>
                  <span style={{ color: "#94A3B8" }}>· {health.description}</span>
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexShrink: 0, paddingTop: 2 }}>
            <GenerateFollowupButton leadId={id} label="Continue conversation" />
            <a href={`/leads/${id}`} style={{ height: 36, padding: "0 14px", borderRadius: 10, border: "1px solid #E2E8F0", background: "white", fontSize: 13, fontWeight: 600, color: "#475569", display: "inline-flex", alignItems: "center", gap: 6, textDecoration: "none" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              Edit Profile
            </a>
          </div>
        </div>
      </div>

      {/* ── Workspace ── */}
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "36px 20px 100px" }}>

        {/* ── 1. Briefing — What's the situation? ── */}
        <div style={{ background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", boxShadow: "0 1px 3px rgba(0,0,0,0.04)", padding: "22px 24px", marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: briefing ? 16 : 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>
              <p style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", margin: 0 }}>Briefing</p>
            </div>
            <RelationshipSummaryButton leadId={id} />
          </div>
          {briefing ? (
            <p style={{ fontSize: 14, color: "#334155", lineHeight: 1.75, margin: 0, padding: "14px 16px", background: "#F8FAFC", borderRadius: 10, borderLeft: "3px solid #10B981" }}>
              {briefing}
            </p>
          ) : (
            <p style={{ fontSize: 13, color: "#94A3B8", margin: 0, paddingTop: 8 }}>
              No briefing yet. Click <strong style={{ color: "#059669" }}>Refresh</strong> to generate one from this lead&apos;s profile and activity.
            </p>
          )}
        </div>

        {/* ── 2. Today — Why am I here? ── */}
        {focusItem && (
          <div style={{ background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", boxShadow: "0 1px 3px rgba(0,0,0,0.04)", padding: "22px 24px", marginBottom: 24 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 14px" }}>Today</p>

            {/* Narrative — explanation + why_now combined */}
            <p style={{ fontSize: 15, color: "#0F172A", lineHeight: 1.7, margin: "0 0 20px", fontWeight: 400 }}>
              {[focusItem.explanation, focusItem.why_now].filter(Boolean).join(" ")}
            </p>

            <div style={{ display: "flex", alignItems: "center", gap: 12, paddingTop: 16, borderTop: "1px solid #F1F5F9" }}>
              <GenerateFollowupButton leadId={id} label={focusItem.action_label ?? "Continue conversation"} />
              {focusItem.estimated_minutes && (
                <span style={{ fontSize: 12, color: "#94A3B8" }}>
                  Estimated time: {focusItem.estimated_minutes} min
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── 3. Pinned Facts — What do I need to remember? ── */}
        {facts.length > 0 && (
          <div style={{ background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", padding: "18px 24px", marginBottom: 24 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em", margin: 0 }}>Profile</p>
              <a href={`/leads/${id}`} style={{ fontSize: 12, color: "#10B981", textDecoration: "none", fontWeight: 600 }}>{editLabel} →</a>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {facts.map(f => (
                <span key={f.label} style={{ fontSize: 12, color: "#475569", background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 8, padding: "5px 12px", display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ color: "#94A3B8", fontSize: 11 }}>{f.label}</span>
                  <span style={{ fontWeight: 600 }}>{f.value}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ── 4. Upcoming — What's coming up? ── */}
        {upcoming.length > 0 && (
          <div style={{ background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", padding: "18px 24px", marginBottom: 24 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 14px" }}>Upcoming</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {upcoming.map(appt => {
                const d = new Date(appt.scheduled_at as string);
                const isToday = dayLabel(d) === "Today";
                return (
                  <div key={appt.id as string} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ width: 38, height: 38, borderRadius: 10, background: isToday ? "#D1FAE5" : "#EFF6FF", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: isToday ? "#059669" : "#1D4ED8", lineHeight: 1.2 }}>
                        {d.toLocaleDateString("en-IE", { day: "numeric" })}
                      </span>
                      <span style={{ fontSize: 9, color: isToday ? "#059669" : "#1D4ED8", textTransform: "uppercase" }}>
                        {d.toLocaleDateString("en-IE", { month: "short" })}
                      </span>
                    </div>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 600, color: "#0F172A", margin: 0 }}>{appt.title as string}</p>
                      <p style={{ fontSize: 12, color: "#64748B", margin: "2px 0 0" }}>
                        {dayLabel(d)} · {d.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── 5. Conversation — What happened before? ── */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 16px" }}>
            Conversation{events.length > 0 ? ` · ${events.length} events` : ""}
          </p>
          {events.length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px 0", color: "#94A3B8" }}>
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ margin: "0 auto 12px", display: "block" }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <p style={{ fontSize: 14, fontWeight: 600, margin: "0 0 6px", color: "#475569" }}>No activity yet</p>
              <p style={{ fontSize: 13, margin: 0, color: "#94A3B8" }}>Emails, viewings, notes, and AI summaries will appear here as the relationship develops.</p>
            </div>
          ) : (
            <ConversationTimeline events={events} />
          )}
        </div>
      </div>

      {/* ── Sticky bar ── */}
      <div style={{ position: "sticky", bottom: 0, background: "rgba(248,250,252,0.95)", backdropFilter: "blur(8px)", borderTop: "1px solid #E2E8F0", padding: "14px 40px", display: "flex", alignItems: "center", gap: 10 }}>
        <GenerateFollowupButton leadId={id} label="Continue conversation" />
        <a href={`/leads/${id}`} style={{ height: 36, padding: "0 16px", borderRadius: 10, border: "1px solid #E2E8F0", background: "white", fontSize: 13, fontWeight: 600, color: "#64748B", display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
          {editLabel}
        </a>
      </div>
    </main>
  );
}
