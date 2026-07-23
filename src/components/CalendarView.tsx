"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AppointmentModal from "./AppointmentModal";
import AppointmentDrawer from "./AppointmentDrawer";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getMonthGrid(monthDate: Date) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells: { date: Date; inMonth: boolean }[] = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    cells.push({ date: new Date(year, month - 1, daysInPrevMonth - i), inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: new Date(year, month, d), inMonth: true });
  }
  while (cells.length < 42) {
    const last = cells[cells.length - 1].date;
    const next = new Date(last);
    next.setDate(next.getDate() + 1);
    cells.push({ date: next, inMonth: false });
  }
  return cells;
}

function initials(name: string) {
  return (name ?? "").split(" ").filter(Boolean).map(p => p[0]).slice(0, 2).join("").toUpperCase();
}

function appointmentStyle(title: string) {
  const t = (title ?? "").toLowerCase();
  if (t.includes("viewing") || t.includes("property"))
    return { bg: "#ECFDF5", border: "#A7F3D0", text: "#065F46", accent: "#10B981", chip: "Viewing" };
  if (t.includes("follow") || t.includes("call"))
    return { bg: "#F5F3FF", border: "#DDD6FE", text: "#4C1D95", accent: "#7C3AED", chip: "Follow-up" };
  if (t.includes("meeting"))
    return { bg: "#EFF6FF", border: "#BFDBFE", text: "#1E3A5F", accent: "#3B82F6", chip: "Meeting" };
  if (t.includes("offer"))
    return { bg: "#FFFBEB", border: "#FDE68A", text: "#78350F", accent: "#F59E0B", chip: "Offer" };
  if (t.includes("online"))
    return { bg: "#EFF6FF", border: "#BFDBFE", text: "#1E3A5F", accent: "#3B82F6", chip: "Online" };
  return { bg: "#F8FAFC", border: "#E2E8F0", text: "#334155", accent: "#64748B", chip: "Appointment" };
}

export default function CalendarView({
  appointments,
  leads,
  agentName,
}: {
  appointments: any[];
  leads: { id: string; name: string }[];
  agentName: string;
}) {
  const router = useRouter();
  const today = useMemo(() => new Date(), []);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [modalDate, setModalDate] = useState<Date | null>(null);
  const [search, setSearch] = useState("");
  const [drawer, setDrawer] = useState<any | null>(null);
  const [activeFilter, setActiveFilter] = useState<"today" | "upcoming" | "viewings" | "followups" | "meetings" | null>(null);

  const cells = useMemo(() => getMonthGrid(currentMonth), [currentMonth]);

  const appointmentsByDay = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const a of appointments) {
      const key = dateKey(new Date(a.scheduled_at));
      if (!map[key]) map[key] = [];
      map[key].push(a);
    }
    for (const key in map) {
      map[key].sort(
        (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime()
      );
    }
    return map;
  }, [appointments]);

  function openCreateModal(date: Date) {
    setEditing(null);
    setModalDate(date);
    setShowModal(true);
  }

  function openEditModal(appointment: any) {
    setEditing(appointment);
    setModalDate(null);
    setShowModal(true);
  }

  function openDrawer(appointment: any) {
    setDrawer(appointment);
  }

  function closeModal() {
    setShowModal(false);
    setEditing(null);
    setModalDate(null);
  }

  // Stats
  const todayKey = dateKey(today);
  const statsToday = (appointmentsByDay[todayKey] || []).length;

  const upcomingCount = useMemo(() => {
    const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
    return appointments.filter((a) => {
      const d = new Date(a.scheduled_at);
      return d >= today && d <= endOfMonth;
    }).length;
  }, [appointments, currentMonth, today]);

  const viewingsCount = useMemo(() =>
    appointments.filter((a) => {
      const t = (a.title ?? "").toLowerCase();
      return t.includes("viewing") || t.includes("property");
    }).length,
  [appointments]);

  const followUpsCount = useMemo(() =>
    appointments.filter((a) => {
      const t = (a.title ?? "").toLowerCase();
      return t.includes("follow") || t.includes("call");
    }).length,
  [appointments]);

  const meetingsCount = useMemo(() =>
    appointments.filter((a) => {
      const t = (a.title ?? "").toLowerCase();
      return t.includes("meeting") || t.includes("online");
    }).length,
  [appointments]);

  const stats = [
    { filterKey: "today" as const, label: "Today", sub: "Appointments", value: statsToday, bg: "#EFF6FF",
      icon: <svg className="w-5 h-5" style={{ color: "#3B82F6" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
    },
    { filterKey: "upcoming" as const, label: "Upcoming", sub: "This Week", value: upcomingCount, bg: "#ECFDF5",
      icon: <svg className="w-5 h-5" style={{ color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    },
    { filterKey: "viewings" as const, label: "Viewings", sub: "This Week", value: viewingsCount, bg: "#F5F3FF",
      icon: <svg className="w-5 h-5" style={{ color: "#7C3AED" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>,
    },
    { filterKey: "followups" as const, label: "Follow-ups", sub: "This Week", value: followUpsCount, bg: "#FFF1F2",
      icon: <svg className="w-5 h-5" style={{ color: "#F43F5E" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>,
    },
    { filterKey: "meetings" as const, label: "Meetings", sub: "This Week", value: meetingsCount, bg: "#FFFBEB",
      icon: <svg className="w-5 h-5" style={{ color: "#D97706" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
    },
  ];

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* ── Toolbar ── */}
      <div className="flex items-center gap-3 mb-3" style={{ height: "44px" }}>
        {/* Left: nav */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              const d = new Date();
              d.setDate(1);
              setCurrentMonth(d);
            }}
            style={{ height: "36px", padding: "0 12px", borderRadius: "10px", background: "white", border: "1px solid #E2E8F0", fontSize: "13px", fontWeight: 600, color: "#475569", cursor: "pointer" }}
          >
            Today
          </button>
          <button
            onClick={() => setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
            style={{ height: "36px", width: "36px", borderRadius: "10px", background: "white", border: "1px solid #E2E8F0", display: "flex", alignItems: "center", justifyContent: "center", color: "#475569", cursor: "pointer" }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button
            onClick={() => setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
            style={{ height: "36px", width: "36px", borderRadius: "10px", background: "white", border: "1px solid #E2E8F0", display: "flex", alignItems: "center", justifyContent: "center", color: "#475569", cursor: "pointer" }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
          </button>
          <span style={{ fontSize: "15px", fontWeight: 700, color: "#0F172A", marginLeft: "4px", whiteSpace: "nowrap" }}>
            {currentMonth.toLocaleString("en-IE", { month: "long", year: "numeric" })}
          </span>
        </div>

        {/* Center: search */}
        <div className="relative flex-1 max-w-sm mx-auto">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by lead, property or location..."
            style={{ width: "100%", height: "36px", paddingLeft: "36px", paddingRight: search ? "32px" : "12px", borderRadius: "10px", background: "white", border: "1px solid #E2E8F0", fontSize: "13px", outline: "none", color: "#0F172A" }}
          />
          {search && (
            <button onClick={() => setSearch("")} style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", color: "#94A3B8", background: "none", border: "none", cursor: "pointer", fontSize: "16px", lineHeight: 1 }}>×</button>
          )}
        </div>

        {/* Right: view toggle + new appointment */}
        <div className="flex items-center gap-2">
          <div style={{ display: "flex", alignItems: "center", gap: "2px", background: "white", border: "1px solid #E2E8F0", borderRadius: "10px", padding: "3px" }}>
            {["Month", "Week", "Agenda"].map((v) => (
              <button
                key={v}
                style={{
                  height: "28px", padding: "0 10px", borderRadius: "7px", fontSize: "12px", fontWeight: 600, cursor: "pointer", border: "none",
                  background: v === "Month" ? "#0F172A" : "transparent",
                  color: v === "Month" ? "white" : "#64748B",
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <button
            onClick={() => openCreateModal(new Date())}
            style={{ height: "36px", padding: "0 14px", borderRadius: "10px", background: "#10B981", color: "white", fontSize: "13px", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", whiteSpace: "nowrap" }}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            New Appointment
          </button>
        </div>
      </div>

      {/* ── Calendar Grid ── */}
      <div
        className="flex flex-col flex-1 min-h-0 bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden"
        style={{ boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}
      >
        {/* Weekday headers */}
        <div className="grid grid-cols-7 border-b border-[#F1F5F9] flex-shrink-0">
          {WEEKDAYS.map((w) => (
            <div key={w} style={{ padding: "8px 0", textAlign: "center", fontSize: "11px", fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              {w}
            </div>
          ))}
        </div>

        {/* Day cells — fill remaining height */}
        <div className="grid grid-cols-7 flex-1 min-h-0" style={{ gridTemplateRows: "repeat(6, 1fr)" }}>
          {cells.map(({ date, inMonth }, i) => {
            const key = dateKey(date);
            const allDayAppointments = appointmentsByDay[key] || [];
            const q = search.trim().toLowerCase();
            const todayKeyInner = dateKey(today);
            let dayAppointments = allDayAppointments;

            // Apply active filter
            if (activeFilter === "today") {
              dayAppointments = key === todayKeyInner ? dayAppointments : [];
            } else if (activeFilter === "upcoming") {
              dayAppointments = dayAppointments.filter((a) => new Date(a.scheduled_at) >= today);
            } else if (activeFilter === "viewings") {
              dayAppointments = dayAppointments.filter((a) => { const t = (a.title ?? "").toLowerCase(); return t.includes("viewing") || t.includes("property"); });
            } else if (activeFilter === "followups") {
              dayAppointments = dayAppointments.filter((a) => { const t = (a.title ?? "").toLowerCase(); return t.includes("follow") || t.includes("call"); });
            } else if (activeFilter === "meetings") {
              dayAppointments = dayAppointments.filter((a) => { const t = (a.title ?? "").toLowerCase(); return t.includes("meeting") || t.includes("online"); });
            }

            // Apply search on top
            if (q) {
              dayAppointments = dayAppointments.filter((a) =>
                (a.leads?.name || "").toLowerCase().includes(q) ||
                (a.location || "").toLowerCase().includes(q) ||
                (a.title || "").toLowerCase().includes(q) ||
                (a.notes || "").toLowerCase().includes(q)
              );
            }
            const isToday = key === dateKey(today);
            const visible = dayAppointments.slice(0, 2);
            const overflow = dayAppointments.length - visible.length;
            const isLastCol = (i + 1) % 7 === 0;

            return (
              <div
                key={i}
                onClick={() => openCreateModal(date)}
                style={{
                  borderBottom: "1px solid #F1F5F9",
                  borderRight: isLastCol ? "none" : "1px solid #F1F5F9",
                  padding: "8px",
                  cursor: "pointer",
                  opacity: inMonth ? 1 : 0.35,
                  overflow: "hidden",
                  minHeight: 0,
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "#FAFAFA"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
              >
                {/* Day number */}
                <div style={{ marginBottom: "4px" }}>
                  {isToday ? (
                    <span style={{ width: "24px", height: "24px", borderRadius: "50%", background: "#10B981", color: "white", fontSize: "12px", fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                      {date.getDate()}
                    </span>
                  ) : (
                    <span style={{ width: "24px", height: "24px", fontSize: "12px", fontWeight: 600, color: "#475569", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                      {date.getDate()}
                    </span>
                  )}
                </div>

                {/* Appointment cards */}
                {visible.map((a) => {
                  const d = new Date(a.scheduled_at);
                  const time = d.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" });
                  const s = appointmentStyle(a.title);
                  return (
                    <AppointmentCard
                      key={a.id}
                      appointment={a}
                      time={time}
                      style={s}
                      onClick={(e) => { e.stopPropagation(); openDrawer(a); }}
                    />
                  );
                })}
                {overflow > 0 && (
                  <div style={{ fontSize: "10px", color: "#64748B", paddingLeft: "2px" }}>+{overflow} more</div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── Stats Bar ── */}
        <div className="grid grid-cols-5 border-t border-[#F1F5F9] flex-shrink-0">
          {stats.map((stat, idx) => {
            const isActive = activeFilter === stat.filterKey;
            return (
              <div
                key={idx}
                style={{
                  display: "flex", flexDirection: "column", alignItems: "flex-start",
                  padding: "16px 20px 14px",
                  borderRight: idx < 4 ? "1px solid #F1F5F9" : "none",
                  background: isActive ? "#F0FDF9" : "transparent",
                  transition: "background 150ms ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: stat.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {stat.icon}
                  </div>
                  <div>
                    <p style={{ fontSize: "11px", fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.05em", lineHeight: 1 }}>{stat.label}</p>
                    <p style={{ fontSize: "24px", fontWeight: 700, color: "#0F172A", lineHeight: 1, marginTop: "3px" }}>{stat.value}</p>
                    <p style={{ fontSize: "11px", color: "#94A3B8", marginTop: "1px" }}>{stat.sub}</p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveFilter(isActive ? null : stat.filterKey)}
                  style={{
                    fontSize: "12px", fontWeight: 600,
                    color: isActive ? "#059669" : "#10B981",
                    background: "none", border: "none", padding: 0, cursor: "pointer",
                    display: "flex", alignItems: "center", gap: "3px",
                    textDecoration: isActive ? "underline" : "none",
                  }}
                >
                  {isActive ? `Clear filter ×` : `View ${stat.label.toLowerCase()} →`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {showModal && (
        <AppointmentModal
          leads={leads}
          appointment={editing}
          defaultDate={modalDate}
          leadEmail={editing?.leads?.email}
          agentName={agentName}
          onClose={closeModal}
          onSaved={() => router.refresh()}
        />
      )}

      {drawer && (
        <AppointmentDrawer
          appointment={drawer}
          onClose={() => setDrawer(null)}
          onEdit={() => { setDrawer(null); openEditModal(drawer); }}
          onSaved={() => { setDrawer(null); router.refresh(); }}
        />
      )}
    </div>
  );
}

function AppointmentCard({
  appointment,
  time,
  style: s,
  onClick,
}: {
  appointment: any;
  time: string;
  style: { bg: string; border: string; text: string; accent: string; chip: string };
  onClick: (e: React.MouseEvent) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const name = appointment.leads?.name ?? "";
  const avatarInitials = name.split(" ").filter(Boolean).map((p: string) => p[0]).slice(0, 2).join("").toUpperCase();

  // Parse type label and location for subtitle line
  const typeShort = s.chip;
  const location = appointment.location ?? "";

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex", alignItems: "stretch", width: "100%", textAlign: "left",
        background: s.bg,
        border: `1px solid ${hovered ? s.accent + "99" : s.border}`,
        borderRadius: "10px",
        marginBottom: "4px",
        cursor: "pointer",
        overflow: "hidden",
        transform: hovered ? "translateY(-1px)" : "translateY(0)",
        boxShadow: hovered ? "0 8px 20px rgba(15,23,42,.08)" : "0 1px 2px rgba(15,23,42,.04)",
        transition: "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
      }}
    >
      {/* Left accent bar */}
      <div style={{ width: "3px", background: s.accent, flexShrink: 0 }} />

      {/* Content */}
      <div style={{ flex: 1, padding: "8px 8px 8px 8px", minWidth: 0, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "6px" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Time */}
          <p style={{ fontSize: "11px", fontWeight: 700, color: s.accent, lineHeight: 1, marginBottom: "3px", letterSpacing: "-0.01em" }}>{time}</p>
          {/* Lead name */}
          <p style={{ fontSize: "12px", fontWeight: 700, color: "#0F172A", lineHeight: 1.2, marginBottom: "3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</p>
          {/* Type · location */}
          <p style={{ fontSize: "11px", color: "#64748B", lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {typeShort}{location ? ` · ${location}` : ""}
          </p>
        </div>

        {/* Avatar */}
        <div style={{
          width: "28px", height: "28px", borderRadius: "50%",
          background: s.accent + "22",
          border: `1.5px solid ${s.accent}44`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "9px", fontWeight: 700, color: s.accent,
          flexShrink: 0, marginTop: "1px",
        }}>
          {avatarInitials}
        </div>
      </div>
    </button>
  );
}
