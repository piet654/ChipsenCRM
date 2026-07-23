import { getLeads } from "@/lib/data/leads";
import Link from "next/link";

function timeSince(date: string | null): string {
  if (!date) return "Never";
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(date).toLocaleDateString("en-IE", { day: "numeric", month: "short" });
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

export default async function ConversationsPage() {
  const allLeads = await getLeads();
  const leads = [...allLeads]
    .sort((a, b) => new Date(b.last_contact_date ?? b.created_at).getTime() - new Date(a.last_contact_date ?? a.created_at).getTime())
    .slice(0, 100);

  const active = leads.filter(l => !["won", "lost"].includes((l.status as string)?.toLowerCase() ?? ""));
  const closed = leads.filter(l => ["won", "lost"].includes((l.status as string)?.toLowerCase() ?? ""));

  return (
    <main style={{ background: "#F8FAFC", minHeight: "100vh" }}>
      {/* Header */}
      <div style={{ background: "#FFFFFF", borderBottom: "1px solid #E2E8F0", padding: "28px 40px 20px" }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: "#0F172A", margin: "0 0 4px" }}>Conversations</h1>
        <p style={{ fontSize: 14, color: "#64748B", margin: 0 }}>
          Every lead, one timeline. {active.length} active conversation{active.length !== 1 ? "s" : ""}.
        </p>
      </div>

      {/* List */}
      <div style={{ maxWidth: 860, margin: "24px auto", padding: "0 20px" }}>

        {active.length === 0 && closed.length === 0 && (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#94A3B8" }}>
            <p style={{ fontSize: 15, fontWeight: 600, color: "#475569", margin: "0 0 6px" }}>No leads yet</p>
            <p style={{ fontSize: 14, margin: 0 }}>Import leads or add your first one to start tracking conversations.</p>
          </div>
        )}

        {/* Active */}
        {active.length > 0 && (
          <div style={{ background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", overflow: "hidden", marginBottom: 20 }}>
            {active.map((lead, i) => {
              const ss = statusColors(lead.status);
              const preview = lead.ai_summary
                ? lead.ai_summary.slice(0, 90) + (lead.ai_summary.length > 90 ? "…" : "")
                : "No AI summary yet.";
              const refDate = lead.last_contact_date ?? lead.created_at;
              const initial = (lead.name as string).charAt(0).toUpperCase();

              return (
                <Link
                  key={lead.id}
                  href={`/conversations/${lead.id}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    padding: "16px 20px",
                    borderBottom: i < active.length - 1 ? "1px solid #F8FAFC" : "none",
                    textDecoration: "none",
                    transition: "background 0.12s",
                  }}
                  className="conv-row"
                >
                  {/* Avatar */}
                  <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#0F172A", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, color: "white", flexShrink: 0 }}>
                    {initial}
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{lead.name}</span>
                      <span style={{ fontSize: 10, fontWeight: 600, color: ss.color, background: ss.bg, padding: "1px 7px", borderRadius: 99 }}>
                        {lead.status}
                      </span>
                      {lead.lead_score && (
                        <span style={{ fontSize: 11, color: "#94A3B8" }}>Score {lead.lead_score}/10</span>
                      )}
                    </div>
                    <p style={{ fontSize: 12, color: "#64748B", margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {preview}
                    </p>
                  </div>

                  {/* Time */}
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <span style={{ fontSize: 11, color: "#94A3B8" }}>{timeSince(refDate)}</span>
                    <svg style={{ display: "block", marginTop: 8, marginLeft: "auto" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Closed */}
        {closed.length > 0 && (
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
              Closed — {closed.length}
            </p>
            <div style={{ background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", overflow: "hidden", opacity: 0.7 }}>
              {closed.map((lead, i) => {
                const ss = statusColors(lead.status);
                const refDate = lead.last_contact_date ?? lead.created_at;
                return (
                  <Link
                    key={lead.id}
                    href={`/conversations/${lead.id}`}
                    style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: i < closed.length - 1 ? "1px solid #F8FAFC" : "none", textDecoration: "none" }}
                    className="conv-row"
                  >
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#94A3B8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "white", flexShrink: 0 }}>
                      {(lead.name as string).charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 600, color: "#475569" }}>{lead.name}</span>
                        <span style={{ fontSize: 10, fontWeight: 600, color: ss.color, background: ss.bg, padding: "1px 7px", borderRadius: 99 }}>{lead.status}</span>
                      </div>
                    </div>
                    <span style={{ fontSize: 11, color: "#94A3B8" }}>{timeSince(refDate)}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <style>{`
        .conv-row:hover { background: #F8FAFC !important; }
      `}</style>
    </main>
  );
}
