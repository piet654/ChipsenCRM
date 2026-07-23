import { getLeadById } from "@/lib/data/leads";
import { getCurrentUserProfile } from "@/lib/data/profile";
import { getAppointmentsForLead } from "@/lib/data/appointments";
import { getLeadActivity } from "@/lib/data/leadActivity";
import GenerateSummaryButton from "@/components/GenerateSummaryButton";
import GenerateFollowupButton from "@/components/GenerateFollowupButton";
import DeleteLeadButton from "@/components/DeleteLeadButton";
import SendWhatsAppButton from "@/components/SendWhatsAppButton";
import CopyButton from "@/components/CopyButton";
import EditableField from "@/components/EditableField";
import EditableStatus from "@/components/EditableStatus";
import LeadAppointments from "@/components/LeadAppointments";
import NotesEditor from "@/components/NotesEditor";

export default async function LeadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [lead, { user, profile }, appointmentsRaw, activityLog] = await Promise.all([
    getLeadById(id),
    getCurrentUserProfile(),
    getAppointmentsForLead(id),
    getLeadActivity(id, 20),
  ]);
  const appointments = [...appointmentsRaw].sort(
    (a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime()
  );
  const focusItems: Record<string, any>[] = [];

  if (!lead) {
    return <div>Lead not found</div>;
  }

  const agentName =
    profile?.name ?? (user?.user_metadata?.name as string | undefined) ?? user?.email ?? "";

  // Temperature badge colors
  const tempBadge =
    lead.temperature === "Hot"
      ? { bg: "#FEE2E2", color: "#DC2626" }
      : lead.temperature === "Warm"
      ? { bg: "#FEF3C7", color: "#D97706" }
      : lead.temperature === "Cold"
      ? { bg: "#EFF6FF", color: "#2563EB" }
      : { bg: "#F1F5F9", color: "#475569" };

  // Status badge styling
  function statusBadgeStyle(s: string) {
    switch (s?.toLowerCase()) {
      case "won":
        return { bg: "#DCFCE7", color: "#16A34A" };
      case "lost":
        return { bg: "#FEE2E2", color: "#DC2626" };
      case "appointment booked":
        return { bg: "#DBEAFE", color: "#1D4ED8" };
      case "contacted":
        return { bg: "#FEF3C7", color: "#D97706" };
      default:
        return { bg: "#F1F5F9", color: "#475569" };
    }
  }

  const statusStyle = statusBadgeStyle(lead.status);

  // Lead score color
  const scoreColor =
    (lead.lead_score ?? 0) >= 8
      ? "#16A34A"
      : (lead.lead_score ?? 0) >= 5
      ? "#D97706"
      : "#DC2626";

  // Conversion probability label
  const convProb = Number(lead.conversion_probability ?? 0);
  const convLabel =
    convProb >= 70
      ? "High potential"
      : convProb >= 40
      ? "Moderate potential"
      : "Low potential";

  // Profile Completeness
  const COMPLETENESS_FIELDS = [
    { key: "email", label: "Email address", weight: 10 },
    { key: "phone", label: "Phone number", weight: 10 },
    { key: "budget", label: "Budget", weight: 15 },
    { key: "timeline", label: "Buying timeline", weight: 15 },
    { key: "financing", label: "Financing status", weight: 15 },
    { key: "motivation", label: "Motivation", weight: 15 },
    { key: "property", label: "Property interest", weight: 10 },
    { key: "notes", label: "Notes", weight: 10 },
  ] as const;
  type CompletenessKey = typeof COMPLETENESS_FIELDS[number]["key"];

  const FIELD_WHY: Record<CompletenessKey, { why: string; time: string }> = {
    email:      { why: "Needed for email follow-ups and AI drafts.", time: "30 sec" },
    phone:      { why: "Enables calls and WhatsApp outreach.", time: "30 sec" },
    budget:     { why: "Lets Chipsen match realistic listings.", time: "1 min" },
    timeline:   { why: "Helps Chipsen decide when to prioritise this lead.", time: "30 sec" },
    financing:  { why: "Shows how ready this buyer is to make an offer.", time: "1 min" },
    motivation: { why: "Reveals urgency and helps tailor recommendations.", time: "1 min" },
    property:   { why: "Narrows which listings are most relevant.", time: "30 sec" },
    notes:      { why: "Extra context that improves AI personalisation.", time: "2 min" },
  };

  const completenessScore = COMPLETENESS_FIELDS.reduce(
    (sum, f) => sum + ((lead as any)[f.key] ? f.weight : 0), 0
  );
  const missingCompletenessFields = COMPLETENESS_FIELDS.filter(f => !(lead as any)[f.key]);
  const completenessColor = completenessScore >= 80 ? "#16A34A" : completenessScore >= 50 ? "#D97706" : "#DC2626";
  const completenessLabel = completenessScore >= 80 ? "Complete" : completenessScore >= 50 ? "Partial" : "Incomplete";

  // Confidence display
  const confidenceLabel = (lead.confidence as string | null) ?? null;
  const confidenceColor = confidenceLabel === "High" ? "#16A34A" : confidenceLabel === "Medium" ? "#D97706" : confidenceLabel === "Low" ? "#DC2626" : "#94A3B8";

  // Build timeline from real lead_activity log
  type TimelineEvent = { date: Date; title: string; detail: string; isFirst: boolean; type: string };

  const timelineEvents: TimelineEvent[] = (activityLog ?? []).map((a, i) => ({
    date: new Date(a.created_at),
    title: a.title,
    detail: a.detail ?? "",
    isFirst: i === 0,
    type: a.type,
  }));

  // Always ensure "Lead created" appears if activity log is empty or doesn't have it
  if (!timelineEvents.some(e => e.type === "created")) {
    timelineEvents.push({
      date: new Date(lead.created_at),
      title: "Lead created",
      detail: `Added to CRM · Status: ${lead.status ?? "New"}`,
      isFirst: timelineEvents.length === 0,
      type: "created",
    });
  }

  return (
    <main style={{ background: "#F8FAFC", minHeight: "100vh" }}>
      {/* ── HEADER BAR ─────────────────────────────────────────────── */}
      <div
        style={{
          background: "#FFFFFF",
          borderBottom: "1px solid #E2E8F0",
        }}
      >
        {/* Back link */}
        <div style={{ padding: "16px 40px 12px" }}>
          <a
            href="/leads"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13,
              color: "#64748B",
              textDecoration: "none",
              fontWeight: 500,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back to Leads
          </a>
        </div>

        {/* Name row + actions */}
        <div
          style={{
            padding: "0 40px 20px",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 24,
          }}
        >
          {/* Left: name + meta */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
              <h1
                style={{
                  fontSize: 32,
                  fontWeight: 700,
                  letterSpacing: "-0.5px",
                  color: "#0F172A",
                  margin: 0,
                }}
              >
                {lead.name}
              </h1>
              {lead.temperature && (
                <span
                  style={{
                    background: tempBadge.bg,
                    color: tempBadge.color,
                    borderRadius: 9999,
                    padding: "3px 12px",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {lead.temperature}
                </span>
              )}
            </div>

            {/* Contact meta row */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                flexWrap: "wrap",
              }}
            >
              {lead.email && (
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13,
                    color: "#64748B",
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                  {lead.email}
                </span>
              )}
              {lead.phone && (
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13,
                    color: "#64748B",
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.89 9.11 19.79 19.79 0 01.82 .49 2 2 0 012.81.68h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L7.09 8.09a16 16 0 006.29 6.29l.97-.97a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
                  </svg>
                  {lead.phone}
                </span>
              )}
              {agentName && (
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13,
                    color: "#64748B",
                  }}
                >
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: "50%",
                      background: "#E2E8F0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 10,
                      fontWeight: 700,
                      color: "#475569",
                      flexShrink: 0,
                    }}
                  >
                    {agentName.charAt(0).toUpperCase()}
                  </span>
                  Lead Owner: <strong style={{ color: "#334155" }}>{agentName}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Right: action buttons */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flexShrink: 0 }}>
            {/* Refresh AI Analysis */}
            <div className="header-btn-wrapper">
              <GenerateSummaryButton leadId={lead.id} />
            </div>

            {/* Refresh Follow-ups */}
            <div className="header-btn-wrapper">
              <GenerateFollowupButton leadId={lead.id} />
            </div>

            {/* WhatsApp */}
            <SendWhatsAppButton
              leadId={lead.id}
              leadName={lead.name}
              phone={lead.phone}
            />

            {/* Delete */}
            <DeleteLeadButton leadId={lead.id} />
          </div>
        </div>
      </div>

      {/* ── STATS ROW ──────────────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: 16,
          margin: "20px 40px",
        }}
      >
        {/* Card 1 — Lead Score */}
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 16,
            border: "1px solid #E2E8F0",
            padding: "20px 24px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <p style={{ fontSize: 11, fontWeight: 600, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 8px" }}>
            Lead Quality
          </p>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 4 }}>
            <span style={{ fontSize: 40, fontWeight: 700, color: scoreColor, lineHeight: 1 }}>
              {lead.lead_score != null ? Number(lead.lead_score).toFixed(1) : "—"}
            </span>
            <span style={{ fontSize: 13, color: "#94A3B8", marginBottom: 5 }}> / 10</span>
          </div>
          {/* Progress bar */}
          {lead.lead_score != null && (
            <div style={{ height: 4, background: "#F1F5F9", borderRadius: 2, marginTop: 10, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${Math.min(100, (Number(lead.lead_score) / 10) * 100)}%`, background: scoreColor, borderRadius: 2, transition: "width 0.4s ease" }} />
            </div>
          )}
          {/* Confidence — separate from the score */}
          {confidenceLabel && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
              <span style={{ fontSize: 11, color: "#94A3B8" }}>Confidence</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: confidenceColor, background: confidenceColor + "18", padding: "1px 8px", borderRadius: 99 }}>
                {confidenceLabel}
              </span>
            </div>
          )}
          {/* Last analyzed timestamp */}
          {lead.last_analyzed_at && (
            <p style={{ fontSize: 10, color: "#CBD5E1", margin: "8px 0 0", textAlign: "right" }}>
              {(() => {
                const diff = (Date.now() - new Date(lead.last_analyzed_at as string).getTime()) / 1000;
                if (diff < 60) return "Updated just now";
                if (diff < 3600) return `Updated ${Math.floor(diff / 60)}m ago`;
                if (diff < 86400) return `Updated ${Math.floor(diff / 3600)}h ago`;
                return `Updated ${Math.floor(diff / 86400)}d ago`;
              })()}
            </p>
          )}
          {/* Decorative sparkline */}
          <svg
            style={{ position: "absolute", bottom: 12, right: 16, opacity: 0.18 }}
            width="52"
            height="24"
            viewBox="0 0 52 24"
            fill="none"
          >
            <polyline
              points="0,20 8,14 16,18 24,8 32,12 40,4 52,10"
              stroke="#10B981"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Card 2 — Profile Completeness */}
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 16,
            border: "1px solid #E2E8F0",
            padding: "20px 24px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <p style={{ fontSize: 11, fontWeight: 600, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 8px" }}>
            Profile Completeness
          </p>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
            <span style={{ fontSize: 40, fontWeight: 700, color: completenessColor, lineHeight: 1 }}>
              {completenessScore}%
            </span>
          </div>
          <div style={{ height: 4, background: "#F1F5F9", borderRadius: 2, marginTop: 10, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${completenessScore}%`, background: completenessColor, borderRadius: 2, transition: "width 0.4s ease" }} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: completenessColor, display: "inline-block", flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: completenessColor, fontWeight: 500 }}>{completenessLabel}</span>
          </div>
        </div>

        {/* Card 3 — Conversion Probability (was Card 2) */}
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 16,
            border: "1px solid #E2E8F0",
            padding: "20px 24px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <p
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "#64748B",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              margin: "0 0 8px",
            }}
          >
            Conversion Probability
          </p>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
            <span
              style={{
                fontSize: 40,
                fontWeight: 700,
                color: "#0F172A",
                lineHeight: 1,
              }}
            >
              {lead.conversion_probability != null
                ? `${lead.conversion_probability}%`
                : "—"}
            </span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              marginTop: 6,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: "#10B981",
                display: "inline-block",
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: 11, color: "#10B981", fontWeight: 500 }}>
              {convLabel}
            </span>
          </div>
          {/* Decorative trend arrow */}
          <svg
            style={{ position: "absolute", bottom: 14, right: 18, opacity: 0.14 }}
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
            <polyline points="17 6 23 6 23 12" />
          </svg>
        </div>

        {/* Card 3 — Status */}
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 16,
            border: "1px solid #E2E8F0",
            padding: "20px 24px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          }}
        >
          <p
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "#64748B",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              margin: "0 0 12px",
            }}
          >
            Status
          </p>
          <div>
            <EditableStatus leadId={lead.id} status={lead.status} />
          </div>
          {lead.next_action && (
            <p
              style={{
                fontSize: 11,
                color: "#64748B",
                marginTop: 10,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              Next step:{" "}
              <span style={{ color: "#334155" }}>
                {lead.next_action}
              </span>
            </p>
          )}
        </div>

        {/* Card 4 — Next Action */}
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 16,
            border: "1px solid #E2E8F0",
            padding: "20px 24px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          }}
        >
          <p
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "#64748B",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              margin: "0 0 10px",
            }}
          >
            Next Action
          </p>
          <p
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#0F172A",
              lineHeight: 1.5,
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              margin: 0,
            }}
          >
            {lead.next_action || "No action planned"}
          </p>
          {lead.follow_up_urgency && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                marginTop: 8,
              }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span style={{ fontSize: 11, color: "#94A3B8" }}>
                Due by:{" "}
                <span style={{ color: "#64748B" }}>
                  {lead.follow_up_urgency}
                </span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── MAIN 3-COLUMN GRID ─────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "340px 1fr 300px",
          gap: 20,
          margin: "0 40px 40px",
        }}
      >
        {/* ── LEFT COLUMN — Contact Details ── */}
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 16,
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            overflow: "hidden",
            alignSelf: "start",
          }}
        >
          <div
            style={{
              padding: "18px 20px 14px",
              borderBottom: "1px solid #F1F5F9",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <h2
              style={{
                fontSize: 15,
                fontWeight: 700,
                color: "#0F172A",
                margin: 0,
              }}
            >
              Contact Details
            </h2>
            <button
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#94A3B8",
                padding: 4,
                borderRadius: 6,
                display: "flex",
                alignItems: "center",
              }}
              title="Edit fields inline"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>
          </div>

          <div>
            {[
              {
                fieldKey: "phone",
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.89 9.11 19.79 19.79 0 01.82 .49 2 2 0 012.81.68h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L7.09 8.09a16 16 0 006.29 6.29l.97-.97a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
                  </svg>
                ),
                label: "Phone",
                content: (
                  <EditableField
                    leadId={lead.id}
                    field="phone"
                    value={lead.phone || ""}
                  />
                ),
              },
              {
                fieldKey: "email",
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                ),
                label: "Email",
                content: (
                  <EditableField
                    leadId={lead.id}
                    field="email"
                    value={lead.email || ""}
                  />
                ),
              },
              {
                fieldKey: "property",
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                ),
                label: "Property Interest",
                content: (
                  <EditableField
                    leadId={lead.id}
                    field="property"
                    value={lead.property || ""}
                  />
                ),
              },
              {
                fieldKey: "budget",
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                ),
                label: "Budget",
                content: (
                  <EditableField
                    leadId={lead.id}
                    field="budget"
                    value={lead.budget || ""}
                    format="currency"
                  />
                ),
              },
              {
                fieldKey: "timeline",
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                ),
                label: "Timeline",
                content: (
                  <EditableField
                    leadId={lead.id}
                    field="timeline"
                    value={lead.timeline || ""}
                  />
                ),
              },
              {
                fieldKey: "financing",
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                    <line x1="1" y1="10" x2="23" y2="10" />
                  </svg>
                ),
                label: "Financing",
                content: (
                  <EditableField
                    leadId={lead.id}
                    field="financing"
                    value={lead.financing || ""}
                  />
                ),
              },
              {
                fieldKey: "lead_source",
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
                  </svg>
                ),
                label: "Source",
                content: (
                  <EditableField
                    leadId={lead.id}
                    field="lead_source"
                    value={lead.lead_source || ""}
                  />
                ),
              },
              {
                fieldKey: null,
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                ),
                label: "Lead Owner",
                content: (
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#0F172A",
                    }}
                  >
                    {agentName || "—"}
                  </span>
                ),
              },
              {
                fieldKey: "motivation",
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
                  </svg>
                ),
                label: "Motivation",
                content: (
                  <EditableField
                    leadId={lead.id}
                    field="motivation"
                    value={lead.motivation || ""}
                  />
                ),
              },
              {
                fieldKey: "notes",
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                ),
                label: "Notes",
                content: (
                  <div style={{ marginTop: 4 }}>
                    <NotesEditor
                      leadId={lead.id}
                      currentNotes={lead.notes || ""}
                    />
                  </div>
                ),
              },
            ].map((row, i) => (
              <div
                key={i}
                id={row.fieldKey ? `field-${row.fieldKey}` : undefined}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 20px",
                  borderBottom: i < 9 ? "1px solid #F8FAFC" : "none",
                  gap: 12,
                  scrollMarginTop: 80,
                }}
              >
                {/* Left: label + value stacked */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: "#94A3B8",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    margin: "0 0 3px",
                  }}>
                    {row.label}
                  </p>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A" }}>
                    {row.content}
                  </div>
                </div>
                {/* Right: icon in gray box */}
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: "#F8FAFC",
                  border: "1px solid #F1F5F9",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}>
                  {row.icon}
                </div>
              </div>
            ))}
          </div>

          {/* ── Additional Information — collapsed by default ── */}
          {(lead.company || lead.job_title || lead.created_at) && (
            <details style={{ borderTop: "1px solid #F1F5F9" }}>
              <summary style={{
                padding: "12px 20px",
                fontSize: 12,
                fontWeight: 600,
                color: "#94A3B8",
                cursor: "pointer",
                listStyle: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                userSelect: "none",
              }}>
                <span>Additional Information</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </summary>
              <div style={{ padding: "0 20px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
                {lead.company && (
                  <div>
                    <p style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 2px" }}>Company</p>
                    <p style={{ fontSize: 13, color: "#475569", margin: 0 }}>{lead.company}</p>
                  </div>
                )}
                {lead.job_title && (
                  <div>
                    <p style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 2px" }}>Job Title</p>
                    <p style={{ fontSize: 13, color: "#475569", margin: 0 }}>{lead.job_title}</p>
                  </div>
                )}
                <div>
                  <p style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 2px" }}>Created</p>
                  <p style={{ fontSize: 13, color: "#475569", margin: 0 }}>
                    {new Date(lead.created_at).toLocaleDateString("en-IE", { day: "numeric", month: "long", year: "numeric" })}
                  </p>
                </div>
              </div>
            </details>
          )}
        </div>

        {/* ── CENTER COLUMN — AI Insights ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Next Best Action (Focus Engine) */}
          {focusItems && focusItems.length > 0 && (
            <div style={{
              background: "#F0FDF9",
              border: "1px solid #A7F3D0",
              borderRadius: 14,
              padding: "14px 18px",
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
            }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: "#10B981", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg style={{ width: 16, height: 16, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18" />
                </svg>
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: "#059669", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 3px" }}>Next Best Action</p>
                <p style={{ fontSize: 13, fontWeight: 600, color: "#0F172A", margin: "0 0 4px" }}>{focusItems[0].title}</p>
                <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 10px", lineHeight: 1.5 }}>{focusItems[0].explanation}</p>
                <button style={{ height: 28, padding: "0 12px", borderRadius: 7, border: "none", background: "#10B981", color: "white", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                  {focusItems[0].action_label}
                </button>
              </div>
            </div>
          )}

          {/* ── Profile Completeness Card — only shown when fields are missing ── */}
          {missingCompletenessFields.length > 0 && (
            <div style={{
              background: "#FFFBEB",
              border: "1px solid #FDE68A",
              borderRadius: 14,
              padding: "16px 20px",
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#92400E" }}>
                    Profile Completeness — {completenessScore}%
                  </span>
                </div>
                <div style={{ height: 5, width: 80, background: "#FDE68A", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${completenessScore}%`, background: completenessColor, borderRadius: 3 }} />
                </div>
              </div>
              <p style={{ fontSize: 12, color: "#78350F", margin: "0 0 12px", lineHeight: 1.5 }}>
                Adding these details helps Chipsen score this lead more accurately and surface better recommendations.
              </p>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {missingCompletenessFields.slice(0, 5).map((f, i) => (
                  <div key={f.key} style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "9px 0",
                    borderTop: i > 0 ? "1px solid #FEF3C7" : undefined,
                  }}>
                    <div style={{ width: 20, height: 20, borderRadius: "50%", border: "1.5px dashed #FCD34D", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 12, fontWeight: 600, color: "#0F172A", margin: 0 }}>{f.label}</p>
                      <p style={{ fontSize: 11, color: "#92400E", margin: "2px 0 0" }}>
                        {FIELD_WHY[f.key].why} · {FIELD_WHY[f.key].time}
                      </p>
                    </div>
                    <a
                      href={`#field-${f.key}`}
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: "#92400E",
                        textDecoration: "none",
                        padding: "4px 10px",
                        border: "1px solid #FCD34D",
                        borderRadius: 6,
                        background: "#FEF3C7",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                      }}
                    >
                      + Add
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 16,
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              padding: "20px 24px",
            }}
          >
            {/* AI Insights header */}
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                marginBottom: 16,
                gap: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#ECFDF5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </div>
                <div>
                  <h2 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", margin: 0 }}>
                    AI Insights
                  </h2>
                  <p style={{ fontSize: 11, color: "#94A3B8", margin: "3px 0 0" }}>
                    Automatically generated by your AI Sales Assistant
                  </p>
                </div>
              </div>
              {lead.best_contact_method && (
                <p style={{ fontSize: 12, color: "#64748B", whiteSpace: "nowrap", flexShrink: 0 }}>
                  Best way to reach:{" "}
                  <strong style={{ color: "#334155" }}>{lead.best_contact_method}</strong>
                </p>
              )}
            </div>

            {/* AI Summary box */}
            <div
              style={{
                background: "#F0FDF9",
                border: "1px solid #A7F3D0",
                borderRadius: 12,
                padding: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#059669" }}>
                  AI Summary
                </span>
              </div>
              <p style={{ fontSize: 13, color: "#334155", lineHeight: 1.7, margin: 0 }}>
                {lead.ai_summary || "No AI summary has been generated yet. Click Refresh AI Analysis to generate one."}
              </p>
            </div>

            {/* Why this score + Potential Risks */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                marginTop: 12,
              }}
            >
              {/* Why this score */}
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #E2E8F0",
                  borderRadius: 12,
                  padding: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8 }}>
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      background: "#DCFCE7",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#0F172A" }}>
                    Why this score?
                  </span>
                </div>
                <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.6, margin: 0 }}>
                  {lead.reasoning || lead.score_reason || "No reasoning available."}
                </p>
              </div>

              {/* Potential Risks */}
              <div
                style={{
                  background: "#FFFBEB",
                  border: "1px solid #FDE68A",
                  borderRadius: 12,
                  padding: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8 }}>
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      background: "#FEF3C7",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#0F172A" }}>
                    Potential Risks
                  </span>
                </div>
                <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.6, margin: 0 }}>
                  {lead.risks || "No significant risks identified."}
                </p>
              </div>
            </div>

            {/* Recommended Actions */}
            <div style={{ marginTop: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="16" />
                  <line x1="8" y1="12" x2="16" y2="12" />
                </svg>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#0F172A" }}>
                  Recommended Actions
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {[
                  lead.next_action,
                  lead.status === "new"
                    ? "Send an introductory message to this lead"
                    : lead.status === "contacted"
                    ? "Follow up within 48 hours to maintain momentum"
                    : lead.status === "appointment booked"
                    ? "Prepare property details before the appointment"
                    : "Review lead profile and update status",
                  "Update contact details if any information is missing",
                ]
                  .filter(Boolean)
                  .slice(0, 3)
                  .map((action, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "9px 12px",
                        background: "#F8FAFC",
                        borderRadius: 8,
                        cursor: "default",
                      }}
                    >
                      <div
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: "50%",
                          border: "1.5px solid #CBD5E1",
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          fontSize: 12,
                          color: "#334155",
                          flex: 1,
                        }}
                      >
                        {action}
                      </span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  ))}
              </div>

              <a
                href="#"
                style={{
                  display: "inline-block",
                  marginTop: 10,
                  fontSize: 12,
                  color: "#10B981",
                  fontWeight: 500,
                  textDecoration: "none",
                }}
              >
                View all recommendations →
              </a>
            </div>

            {/* Generate buttons */}
            <div
              style={{
                display: "flex",
                gap: 8,
                marginTop: 16,
                paddingTop: 16,
                borderTop: "1px solid #F1F5F9",
              }}
            >
              <GenerateSummaryButton leadId={lead.id} />
              <GenerateFollowupButton leadId={lead.id} />
            </div>
          </div>

          {/* ── AI Follow-Up Messages ── */}
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 16,
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              padding: "20px 24px",
            }}
          >
            <div style={{ marginBottom: 16 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", margin: "0 0 4px" }}>
                AI Follow-Up Messages
              </h2>
              <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>
                Channel-optimised drafts ready to send. Click{" "}
                <strong style={{ color: "#64748B" }}>Refresh Follow-ups</strong> to create or refresh.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {/* Email */}
              <div
                style={{
                  border: "1px solid #E2E8F0",
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "10px 14px",
                    background: "#10B981",
                    color: "#FFFFFF",
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>Email</span>
                  {lead.email && (
                    <span
                      style={{
                        fontSize: 11,
                        color: "rgba(255,255,255,0.75)",
                        marginLeft: "auto",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: 120,
                      }}
                    >
                      → {lead.email}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    background: "#F8FAFC",
                    padding: "14px",
                    fontSize: 13,
                    color: "#475569",
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.7,
                    minHeight: 80,
                  }}
                >
                  {lead.follow_up_message || (
                    <span style={{ color: "#94A3B8", fontStyle: "italic" }}>
                      No email generated yet — click Refresh Follow-ups above.
                    </span>
                  )}
                </div>
                {lead.follow_up_message && (
                  <div
                    style={{
                      padding: "8px 14px",
                      borderTop: "1px solid #E2E8F0",
                      background: "#FFFFFF",
                    }}
                  >
                    <CopyButton text={lead.follow_up_message} />
                  </div>
                )}
              </div>

              {/* WhatsApp */}
              <div
                style={{
                  border: "1px solid #E2E8F0",
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "10px 14px",
                    background: "#075E54",
                    color: "#FFFFFF",
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.117.553 4.103 1.522 5.83L0 24l6.335-1.652A11.954 11.954 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.885 0-3.659-.51-5.19-1.404l-.372-.22-3.762.98.998-3.662-.242-.383A9.956 9.956 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
                  </svg>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>WhatsApp</span>
                  {lead.phone && (
                    <span
                      style={{
                        fontSize: 11,
                        color: "rgba(255,255,255,0.7)",
                        marginLeft: "auto",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: 100,
                      }}
                    >
                      → {lead.phone}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    background: "#E5DDD5",
                    padding: "14px",
                    minHeight: 80,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-end",
                  }}
                >
                  {lead.whatsapp_follow_up ? (
                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                      <div
                        style={{
                          background: "#DCF8C6",
                          borderRadius: "14px 14px 2px 14px",
                          padding: "8px 12px",
                          maxWidth: "85%",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
                        }}
                      >
                        <p
                          style={{
                            fontSize: 12,
                            color: "#1a1a1a",
                            lineHeight: 1.6,
                            whiteSpace: "pre-wrap",
                            margin: 0,
                          }}
                        >
                          {lead.whatsapp_follow_up}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p
                      style={{
                        fontSize: 11,
                        color: "#94A3B8",
                        fontStyle: "italic",
                        textAlign: "center",
                        margin: 0,
                      }}
                    >
                      No WhatsApp message generated yet.
                    </p>
                  )}
                </div>
                {lead.whatsapp_follow_up && (
                  <div
                    style={{
                      padding: "8px 14px",
                      borderTop: "1px solid #E2E8F0",
                      background: "#FFFFFF",
                    }}
                  >
                    <CopyButton text={lead.whatsapp_follow_up} />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── Appointments ── */}
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 16,
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              overflow: "hidden",
            }}
          >
            <LeadAppointments
              leadId={lead.id}
              leadEmail={lead.email}
              agentName={agentName}
              appointments={appointments ?? []}
            />
          </div>
        </div>

        {/* ── RIGHT COLUMN — Activity Timeline ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 16,
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              padding: "20px",
              alignSelf: "start",
            }}
          >
            {/* Timeline header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 20,
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", margin: 0 }}>
                Activity Timeline
              </h2>
            </div>

            {/* Timeline list */}
            <div style={{ position: "relative" }}>
              {timelineEvents.map((event, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    gap: 12,
                    paddingBottom: i < timelineEvents.length - 1 ? 20 : 0,
                    position: "relative",
                  }}
                >
                  {/* Connector line */}
                  {i < timelineEvents.length - 1 && (
                    <div
                      style={{
                        position: "absolute",
                        left: 9,
                        top: 22,
                        bottom: 0,
                        width: 1.5,
                        background: "#E2E8F0",
                      }}
                    />
                  )}
                  {/* Dot — color by activity type */}
                  {(() => {
                    const dotColors: Record<string, string> = {
                      created: "#94A3B8", appointment: "#10B981", status_changed: "#3B82F6",
                      followup_generated: "#7C3AED", summary_refreshed: "#F59E0B",
                      email_sent: "#06B6D4", whatsapp_sent: "#25D366",
                      note_added: "#F97316", field_updated: "#94A3B8", call_logged: "#EF4444",
                    };
                    const color = dotColors[event.type] ?? "#CBD5E1";
                    return (
                      <div style={{
                        width: 20, height: 20, borderRadius: "50%",
                        background: i === 0 ? color : "#E2E8F0",
                        border: i === 0 ? `2px solid ${color}` : "2px solid #E2E8F0",
                        flexShrink: 0, marginTop: 1,
                        boxShadow: i === 0 ? `0 0 0 3px ${color}26` : "none",
                      }} />
                    );
                  })()}
                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                      <p style={{ fontSize: 12, fontWeight: 700, color: "#0F172A", margin: "0 0 2px" }}>
                        {event.title}
                      </p>
                      <span style={{ fontSize: 10, color: "#94A3B8", whiteSpace: "nowrap", flexShrink: 0 }}>
                        {(() => {
                          const diff = (Date.now() - event.date.getTime()) / 1000;
                          if (diff < 60) return "just now";
                          if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
                          if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
                          if (diff < 172800) return "Yesterday";
                          return event.date.toLocaleDateString("en-IE", { day: "numeric", month: "short" });
                        })()}
                      </span>
                    </div>
                    {event.detail && (
                      <p style={{ fontSize: 11, color: "#64748B", margin: 0, lineHeight: 1.4 }}>
                        {event.detail}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <a
              href="#"
              style={{
                display: "inline-block",
                marginTop: 16,
                paddingTop: 14,
                borderTop: "1px solid #F1F5F9",
                width: "100%",
                fontSize: 12,
                color: "#10B981",
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              View full activity →
            </a>
          </div>

          {/* ── Status Card ── */}
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 16,
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              padding: "20px",
            }}
          >
            <h3
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: "#0F172A",
                margin: "0 0 12px",
              }}
            >
              Lead Status
            </h3>
            <EditableStatus leadId={lead.id} status={lead.status} />
            <div
              style={{
                marginTop: 12,
                padding: 12,
                background: "#F8FAFC",
                borderRadius: 8,
              }}
            >
              <p style={{ fontSize: 11, color: "#64748B", margin: "0 0 4px" }}>
                Current stage
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    height: 6,
                    flex: 1,
                    borderRadius: 3,
                    background: "#E2E8F0",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width:
                        lead.status === "won"
                          ? "100%"
                          : lead.status === "appointment booked"
                          ? "75%"
                          : lead.status === "contacted"
                          ? "50%"
                          : lead.status === "lost"
                          ? "20%"
                          : "10%",
                      background:
                        lead.status === "won"
                          ? "#16A34A"
                          : lead.status === "lost"
                          ? "#DC2626"
                          : "#10B981",
                      borderRadius: 3,
                      transition: "width 0.3s ease",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ── Quick Stats ── */}
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 16,
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              padding: "20px",
            }}
          >
            <h3
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: "#0F172A",
                margin: "0 0 14px",
              }}
            >
              Quick Info
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                {
                  label: "Date Added",
                  value: new Date(lead.created_at).toLocaleDateString("en-IE", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  }),
                },
                {
                  label: "Last Contact",
                  value: lead.last_contact_date
                    ? new Date(lead.last_contact_date).toLocaleDateString(
                        "en-IE",
                        { day: "numeric", month: "short", year: "numeric" }
                      )
                    : "Not recorded",
                },
                {
                  label: "Temperature",
                  value: lead.temperature || "Not set",
                },
                {
                  label: "Appointments",
                  value: `${(appointments ?? []).length} total`,
                },
              ].map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: 12,
                  }}
                >
                  <span style={{ color: "#94A3B8" }}>{item.label}</span>
                  <span style={{ color: "#334155", fontWeight: 600 }}>
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Inline style overrides for action buttons in header */}
      <style>{`
        .header-btn-wrapper button {
          height: 36px;
          border-radius: 10px;
          border: 1px solid #E2E8F0;
          background: #FFFFFF;
          color: #059669;
          font-size: 13px;
          font-weight: 600;
          padding: 0 16px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          transition: background 0.15s;
        }
        .header-btn-wrapper button:hover {
          background: #F0FDF4;
        }
        .header-btn-wrapper button:disabled {
          opacity: 0.5;
        }
      `}</style>
    </main>
  );
}
