"use client";

import { useEffect, useState } from "react";
import { Clock, User, Home, Phone, MapPin, X, CheckCircle, MessageSquare, Pencil } from "lucide-react";

const STATUS_LABELS: Record<string, { label: string; bg: string; text: string }> = {
  scheduled:  { label: "Scheduled",  bg: "#EFF6FF", text: "#2563EB" },
  confirmed:  { label: "Confirmed",  bg: "#ECFDF5", text: "#059669" },
  completed:  { label: "Completed",  bg: "#F0FDF4", text: "#16A34A" },
  no_show:    { label: "No-show",    bg: "#FFF7ED", text: "#D97706" },
  cancelled:  { label: "Cancelled",  bg: "#FEF2F2", text: "#DC2626" },
};

function typeLabel(title: string) {
  const t = (title ?? "").toLowerCase();
  if (t.includes("viewing") || t.includes("property")) return { label: "Viewing", bg: "#ECFDF5", text: "#065F46" };
  if (t.includes("follow") || t.includes("call")) return { label: "Follow-up", bg: "#F5F3FF", text: "#5B21B6" };
  if (t.includes("meeting")) return { label: "Meeting", bg: "#EFF6FF", text: "#1D4ED8" };
  if (t.includes("online")) return { label: "Online", bg: "#EFF6FF", text: "#1D4ED8" };
  if (t.includes("offer")) return { label: "Offer", bg: "#FFFBEB", text: "#92400E" };
  return { label: title ?? "Appointment", bg: "#F8FAFC", text: "#475569" };
}

function accentColor(title: string) {
  const t = (title ?? "").toLowerCase();
  if (t.includes("viewing") || t.includes("property")) return "#10B981";
  if (t.includes("follow") || t.includes("call")) return "#7C3AED";
  if (t.includes("meeting") || t.includes("offer")) return "#3B82F6";
  if (t.includes("online")) return "#3B82F6";
  return "#64748B";
}

export default function AppointmentDrawer({
  appointment,
  onClose,
  onEdit,
  onSaved,
}: {
  appointment: any;
  onClose: () => void;
  onEdit: () => void;
  onSaved: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    // trigger slide-in on mount
    requestAnimationFrame(() => setVisible(true));
  }, []);

  function handleClose() {
    setVisible(false);
    setTimeout(onClose, 220);
  }

  async function markComplete() {
    setCompleting(true);
    await fetch("/api/update-appointment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appointmentId: appointment.id, status: "completed" }),
    });
    setCompleting(false);
    onSaved();
    handleClose();
  }

  const d = new Date(appointment.scheduled_at);
  const endD = new Date(d.getTime() + (appointment.duration_minutes ?? 30) * 60000);
  const timeStr = `${d.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" })} – ${endD.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" })}`;
  const dateStr = d.toLocaleDateString("en-IE", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  const accent = accentColor(appointment.title);
  const typeBadge = typeLabel(appointment.title);
  const statusBadge = STATUS_LABELS[appointment.status] ?? STATUS_LABELS["scheduled"];

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={handleClose}
        style={{
          position: "fixed", inset: 0, zIndex: 40,
          background: "rgba(15,23,42,0.3)",
          backdropFilter: "blur(2px)",
          opacity: visible ? 1 : 0,
          transition: "opacity 220ms ease",
        }}
      />

      {/* Drawer */}
      <div
        style={{
          position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 50,
          width: "420px",
          background: "white",
          boxShadow: "-4px 0 40px rgba(15,23,42,.12)",
          display: "flex", flexDirection: "column",
          transform: visible ? "translateX(0)" : "translateX(100%)",
          transition: "transform 220ms cubic-bezier(.25,.46,.45,.94)",
          borderRadius: "20px 0 0 20px",
          overflow: "hidden",
        }}
      >
        {/* Color bar at top */}
        <div style={{ height: "4px", background: accent, flexShrink: 0 }} />

        {/* Header */}
        <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid #F1F5F9", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <span style={{ fontSize: "11px", fontWeight: 600, padding: "2px 8px", borderRadius: "999px", background: typeBadge.bg, color: typeBadge.text }}>
                  {typeBadge.label}
                </span>
                <span style={{ fontSize: "11px", fontWeight: 600, padding: "2px 8px", borderRadius: "999px", background: statusBadge.bg, color: statusBadge.text }}>
                  {statusBadge.label}
                </span>
              </div>
              <h2 style={{ fontSize: "18px", fontWeight: 700, color: "#0F172A", lineHeight: 1.2 }}>
                {appointment.leads?.name ?? "Unknown Lead"}
              </h2>
              <p style={{ fontSize: "13px", color: "#64748B", marginTop: "4px" }}>{appointment.title}</p>
            </div>
            <button
              onClick={handleClose}
              style={{ width: "32px", height: "32px", borderRadius: "8px", border: "1px solid #E2E8F0", background: "white", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#64748B" }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
          {/* Detail rows */}
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>

            <DetailRow icon={<Clock size={15} color={accent} />} label="Time">
              <span style={{ fontSize: "14px", fontWeight: 600, color: "#0F172A" }}>{timeStr}</span>
              <span style={{ fontSize: "12px", color: "#64748B", marginTop: "1px" }}>{dateStr}</span>
            </DetailRow>

            {appointment.leads?.name && (
              <DetailRow icon={<User size={15} color={accent} />} label="Client">
                <span style={{ fontSize: "14px", fontWeight: 600, color: "#0F172A" }}>{appointment.leads.name}</span>
                {appointment.leads.email && (
                  <span style={{ fontSize: "12px", color: "#64748B", marginTop: "1px" }}>{appointment.leads.email}</span>
                )}
              </DetailRow>
            )}

            {appointment.location && (
              <DetailRow icon={<MapPin size={15} color={accent} />} label="Location">
                <span style={{ fontSize: "14px", fontWeight: 600, color: "#0F172A" }}>{appointment.location}</span>
              </DetailRow>
            )}

            {appointment.agent && (
              <DetailRow icon={<User size={15} color="#94A3B8" />} label="Agent">
                <span style={{ fontSize: "14px", fontWeight: 600, color: "#0F172A" }}>{appointment.agent}</span>
              </DetailRow>
            )}

            {appointment.notes && (
              <div style={{ background: "#F8FAFC", borderRadius: "12px", padding: "14px", border: "1px solid #F1F5F9" }}>
                <p style={{ fontSize: "11px", fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" }}>Notes</p>
                <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.6 }}>{appointment.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ padding: "16px 24px", borderTop: "1px solid #F1F5F9", display: "flex", gap: "10px", flexShrink: 0 }}>
          <button
            onClick={onEdit}
            style={{ flex: 1, height: "40px", borderRadius: "10px", border: "1px solid #E2E8F0", background: "white", color: "#475569", fontSize: "13px", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
          >
            <Pencil size={14} /> Edit
          </button>
          <button
            onClick={markComplete}
            disabled={completing || appointment.status === "completed"}
            style={{ flex: 1, height: "40px", borderRadius: "10px", border: "none", background: appointment.status === "completed" ? "#ECFDF5" : "#10B981", color: appointment.status === "completed" ? "#059669" : "white", fontSize: "13px", fontWeight: 600, cursor: appointment.status === "completed" ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", opacity: completing ? 0.7 : 1 }}
          >
            <CheckCircle size={14} />
            {appointment.status === "completed" ? "Completed" : completing ? "Saving…" : "Mark Complete"}
          </button>
        </div>
      </div>
    </>
  );
}

function DetailRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
      <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#F8FAFC", border: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "1px" }}>
        {icon}
      </div>
      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
        <span style={{ fontSize: "11px", fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "2px" }}>{label}</span>
        {children}
      </div>
    </div>
  );
}
