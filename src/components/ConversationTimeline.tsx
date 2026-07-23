"use client";
import { useState } from "react";

export type TimelineEvent = {
  id: string;
  date: string; // ISO string
  type: string;
  title: string;
  detail: string;
};

const FILTERS = ["All", "Communication", "Meetings", "AI", "Notes", "System"] as const;
type Filter = typeof FILTERS[number];

const FILTER_TYPES: Record<Filter, Set<string> | null> = {
  All:           null,
  Communication: new Set(["email_sent", "email", "whatsapp_sent", "call_logged"]),
  Meetings:      new Set(["appointment_completed", "appointment_scheduled", "appointment_cancelled"]),
  AI:            new Set(["followup_generated", "summary_refreshed"]),
  Notes:         new Set(["note_added"]),
  System:        new Set(["created", "status_changed", "field_updated"]),
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" });
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const eventDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = Math.round((today.getTime() - eventDay.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return d.toLocaleDateString("en-IE", { weekday: "long" });
  return d.toLocaleDateString("en-IE", { day: "numeric", month: "long", year: "numeric" });
}

function groupByDay(events: TimelineEvent[]): [string, TimelineEvent[]][] {
  const map = new Map<string, TimelineEvent[]>();
  for (const e of events) {
    const key = dayLabel(e.date);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(e);
  }
  return Array.from(map.entries());
}

function EventIcon({ type }: { type: string }) {
  type IconCfg = { bg: string; color: string; path: string };
  const CFG: Record<string, IconCfg> = {
    email_sent:            { bg: "#DBEAFE", color: "#1D4ED8", path: "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6 12 13 2 6" },
    followup_generated:    { bg: "#EDE9FE", color: "#7C3AED", path: "M12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" },
    summary_refreshed:     { bg: "#D1FAE5", color: "#059669", path: "M12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" },
    appointment_completed: { bg: "#D1FAE5", color: "#059669", path: "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10" },
    appointment_scheduled: { bg: "#DBEAFE", color: "#1D4ED8", path: "M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" },
    appointment_cancelled: { bg: "#FEE2E2", color: "#DC2626", path: "M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" },
    whatsapp_sent:         { bg: "#D1FAE5", color: "#16A34A", path: "M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" },
    call_logged:           { bg: "#F3E8FF", color: "#7C3AED", path: "M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.89 9.11 19.79 19.79 0 01.82.49 2 2 0 012.81.68h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L7.09 8.09a16 16 0 006.29 6.29l.97-.97a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" },
    note_added:            { bg: "#FEF3C7", color: "#D97706", path: "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z M14 2v6h6 M16 13H8 M16 17H8" },
    status_changed:        { bg: "#F1F5F9", color: "#64748B", path: "M9 12l2 2 4-4 M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
    created:               { bg: "#F1F5F9", color: "#94A3B8", path: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M12 8v4 M12 16h.01" },
    field_updated:         { bg: "#F1F5F9", color: "#94A3B8", path: "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7 M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" },
  };
  const c = CFG[type] ?? { bg: "#F1F5F9", color: "#94A3B8", path: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" };

  return (
    <div style={{ width: 30, height: 30, borderRadius: "50%", background: c.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={c.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {c.path.split(" M").map((d, i) => (
          <path key={i} d={i === 0 ? d : `M${d}`} />
        ))}
      </svg>
    </div>
  );
}

export default function ConversationTimeline({ events }: { events: TimelineEvent[] }) {
  const [activeFilter, setActiveFilter] = useState<Filter>("All");
  const [search, setSearch] = useState("");

  const searchLower = search.toLowerCase().trim();

  const filtered = events
    .filter(e => activeFilter === "All" || (FILTER_TYPES[activeFilter]?.has(e.type) ?? false))
    .filter(e => !searchLower || e.title.toLowerCase().includes(searchLower) || e.detail.toLowerCase().includes(searchLower));

  const groups = groupByDay(filtered);

  // Count per filter for badge display
  const counts: Record<Filter, number> = {} as Record<Filter, number>;
  for (const f of FILTERS) {
    counts[f] = f === "All" ? events.length : events.filter(e => FILTER_TYPES[f]?.has(e.type) ?? false).length;
  }

  return (
    <div>
      {/* Search */}
      <div style={{ position: "relative", marginBottom: 14 }}>
        <svg style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search conversation…"
          style={{ width: "100%", boxSizing: "border-box", height: 36, paddingLeft: 34, paddingRight: 12, border: "1px solid #E2E8F0", borderRadius: 10, fontSize: 13, color: "#0F172A", outline: "none", background: "white" }}
        />
        {search && (
          <button onClick={() => setSearch("")} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#94A3B8", padding: 2 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        )}
      </div>

      {/* Filter pills */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
        {FILTERS.map(f => {
          const active = f === activeFilter;
          const count = counts[f];
          if (f !== "All" && count === 0) return null;
          return (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              style={{
                height: 30,
                padding: "0 12px",
                borderRadius: 99,
                border: active ? "1px solid #10B981" : "1px solid #E2E8F0",
                background: active ? "#ECFDF5" : "white",
                fontSize: 12,
                fontWeight: active ? 700 : 500,
                color: active ? "#059669" : "#64748B",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                transition: "all 0.12s",
              }}
            >
              {f}
              {f !== "All" && (
                <span style={{ fontSize: 10, color: active ? "#059669" : "#94A3B8" }}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Timeline */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px 0", color: "#94A3B8" }}>
          <p style={{ fontSize: 13, margin: 0 }}>
            {searchLower ? `No results for "${search}"` : `No ${activeFilter.toLowerCase()} events recorded yet.`}
          </p>
        </div>
      ) : (
        groups.map(([label, dayEvents]) => (
          <div key={label} style={{ marginBottom: 28 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em", whiteSpace: "nowrap" }}>
                {label}
              </span>
              <div style={{ flex: 1, height: 1, background: "#F1F5F9" }} />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {dayEvents.map(event => (
                <div
                  key={event.id}
                  style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 16px", background: "#FFFFFF", borderRadius: 12, border: "1px solid #F1F5F9" }}
                >
                  <EventIcon type={event.type} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: "#0F172A", margin: 0 }}>{event.title}</p>
                    {event.detail && (
                      <p style={{ fontSize: 12, color: "#64748B", margin: "3px 0 0", lineHeight: 1.55 }}>{event.detail}</p>
                    )}
                  </div>
                  <span style={{ fontSize: 11, color: "#94A3B8", flexShrink: 0, marginTop: 2 }}>
                    {formatTime(event.date)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
