"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import NavActions from "./NavActions";

// ─── Types ────────────────────────────────────────────────────────────────────

type TeamTab = "members" | "roles" | "teams" | "activity";

type Member = {
  id: string;
  name: string | null;
  avatar_url: string | null;
  role: string | null;
  department: string | null;
  status: string | null;
  last_active: string | null;
  is_active: boolean | null;
  phone: string | null;
};

type Invitation = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role: string | null;
  department: string | null;
  status: string;
  created_at: string;
  expires_at: string | null;
};

type ActivityItem = {
  id: string;
  user_id: string | null;
  action: string;
  object_type: string | null;
  object_id: string | null;
  object_name: string | null;
  created_at: string;
};

type Department = {
  id: string;
  name: string;
  description: string | null;
  manager_id: string | null;
  created_at: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const ROLES = [
  {
    id: "owner",
    label: "Owner",
    description: "Full access to all features and settings",
    color: "#6D28D9",
    bg: "#F5F3FF",
    icon: (
      <svg style={{ width: 18, height: 18 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
      </svg>
    ),
    permissions: ["Dashboard", "Analytics", "Leads", "Pipeline", "Calendar", "Properties", "Inbox", "Tasks", "Settings", "Team"],
  },
  {
    id: "manager",
    label: "Manager",
    description: "Manage team members and most CRM features",
    color: "#1D4ED8",
    bg: "#EFF6FF",
    icon: (
      <svg style={{ width: 18, height: 18 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
      </svg>
    ),
    permissions: ["Dashboard", "Analytics", "Leads", "Pipeline", "Calendar", "Properties", "Inbox", "Tasks", "Team"],
  },
  {
    id: "agent",
    label: "Agent",
    description: "Standard CRM access for day-to-day tasks",
    color: "#059669",
    bg: "#ECFDF5",
    icon: (
      <svg style={{ width: 18, height: 18 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
      </svg>
    ),
    permissions: ["Dashboard", "Leads", "Pipeline", "Calendar", "Properties", "Inbox", "Tasks"],
  },
  {
    id: "assistant",
    label: "Assistant",
    description: "Limited read-only access to assigned items",
    color: "#D97706",
    bg: "#FFF7ED",
    icon: (
      <svg style={{ width: 18, height: 18 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
      </svg>
    ),
    permissions: ["Dashboard", "Leads", "Calendar", "Inbox"],
  },
];

const ALL_PERMISSIONS = ["Dashboard", "Analytics", "Leads", "Pipeline", "Calendar", "Properties", "Inbox", "Tasks", "Settings", "Team"];

const STATUS_STYLES: Record<string, { bg: string; color: string; dot: string }> = {
  online: { bg: "#ECFDF5", color: "#059669", dot: "#10B981" },
  away: { bg: "#FFF7ED", color: "#D97706", dot: "#F59E0B" },
  offline: { bg: "#F1F5F9", color: "#64748B", dot: "#94A3B8" },
};

const ROLE_STYLES: Record<string, { bg: string; color: string }> = {
  owner: { bg: "#F5F3FF", color: "#6D28D9" },
  manager: { bg: "#EFF6FF", color: "#1D4ED8" },
  agent: { bg: "#ECFDF5", color: "#059669" },
  assistant: { bg: "#FFF7ED", color: "#D97706" },
};

const AVATAR_COLORS = [
  "#10B981", "#3B82F6", "#8B5CF6", "#F59E0B", "#EF4444",
  "#06B6D4", "#EC4899", "#14B8A6", "#F97316", "#6366F1",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string | null): string {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function avatarColor(name: string | null): string {
  if (!name) return AVATAR_COLORS[0];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

function timeAgo(date: string | null): string {
  if (!date) return "Never";
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(date).toLocaleDateString("en-IE", { day: "numeric", month: "short" });
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-IE", { day: "numeric", month: "short", year: "numeric" });
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton({ w, h, radius = 6 }: { w: number | string; h: number; radius?: number }) {
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: radius,
        background: "linear-gradient(90deg, #F1F5F9 0%, #E2E8F0 50%, #F1F5F9 100%)",
        backgroundSize: "200% 100%",
        animation: "shimmer 1.5s infinite",
      }}
    />
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ name, size = 38 }: { name: string | null; size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: avatarColor(name),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.34,
        fontWeight: 700,
        color: "white",
        flexShrink: 0,
        letterSpacing: 0.5,
      }}
    >
      {initials(name)}
    </div>
  );
}

// ─── Role Badge ───────────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: string | null }) {
  const r = role ?? "agent";
  const style = ROLE_STYLES[r] ?? ROLE_STYLES.agent;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "3px 10px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        background: style.bg,
        color: style.color,
        textTransform: "capitalize",
      }}
    >
      {r}
    </span>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string | null }) {
  const s = (status ?? "offline").toLowerCase();
  const style = STATUS_STYLES[s] ?? STATUS_STYLES.offline;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "3px 10px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        background: style.bg,
        color: style.color,
        textTransform: "capitalize",
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: style.dot, flexShrink: 0 }} />
      {s}
    </span>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  icon,
  iconBg,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  iconBg: string;
}) {
  return (
    <div
      style={{
        background: "white",
        border: "1px solid #E2E8F0",
        borderRadius: 14,
        padding: "16px 20px",
        display: "flex",
        alignItems: "center",
        gap: 14,
      }}
    >
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 12,
          background: iconBg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 4, fontWeight: 500 }}>{label}</div>
      </div>
    </div>
  );
}

// ─── Invite Modal ─────────────────────────────────────────────────────────────

interface InviteModalProps {
  onClose: () => void;
  onInvited: (inv: Invitation) => void;
  departments: Department[];
}

function InviteModal({ onClose, onInvited, departments }: InviteModalProps) {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    role: "agent",
    department: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.email) { setError("Email is required."); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/team/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json() as { invitation?: Invitation; error?: string };
      if (!res.ok || data.error) { setError(data.error ?? "Failed to send invitation."); return; }
      if (data.invitation) onInvited(data.invitation);
      onClose();
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div
        onClick={onClose}
        style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000 }}
      />
      <div
        style={{
          position: "fixed",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1001,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            background: "white",
            borderRadius: 20,
            width: 480,
            boxShadow: "0 24px 64px rgba(15,23,42,.20)",
            pointerEvents: "all",
            overflow: "hidden",
          }}
        >
          {/* Header */}
          <div style={{ padding: "22px 24px 18px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg style={{ width: 18, height: 18, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Invite Team Member</div>
                <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 1 }}>Send an invitation link via email</div>
              </div>
            </div>
            <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid #E2E8F0", background: "white", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 18 }}>×</button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ padding: "20px 24px 24px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>First Name</label>
                <input
                  value={form.first_name}
                  onChange={(e) => setForm((p) => ({ ...p, first_name: e.target.value }))}
                  placeholder="Jane"
                  style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>Last Name</label>
                <input
                  value={form.last_name}
                  onChange={(e) => setForm((p) => ({ ...p, last_name: e.target.value }))}
                  placeholder="Smith"
                  style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>
                Email <span style={{ color: "#EF4444" }}>*</span>
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="jane@example.com"
                style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", boxSizing: "border-box" }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                  style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", boxSizing: "border-box", background: "white" }}
                >
                  {ROLES.map((r) => (
                    <option key={r.id} value={r.id}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>Team / Department</label>
                <select
                  value={form.department}
                  onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                  style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", boxSizing: "border-box", background: "white" }}
                >
                  <option value="">No team</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>Message (optional)</label>
              <textarea
                value={form.message}
                onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="Add a personal message to the invitation..."
                rows={3}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", resize: "vertical", boxSizing: "border-box", fontFamily: "inherit" }}
              />
            </div>

            {error && (
              <div style={{ marginBottom: 14, padding: "10px 14px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, fontSize: 13, color: "#DC2626" }}>{error}</div>
            )}

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={onClose}
                style={{ height: 38, padding: "0 18px", borderRadius: 9, border: "1px solid #E2E8F0", background: "white", fontSize: 13, fontWeight: 600, color: "#475569", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{ height: 38, padding: "0 20px", borderRadius: 9, border: "none", background: loading ? "#A7F3D0" : "#10B981", fontSize: 13, fontWeight: 700, color: "white", cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 7 }}
              >
                {loading ? (
                  <>
                    <svg style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Sending…
                  </>
                ) : (
                  <>
                    <svg style={{ width: 14, height: 14 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                    </svg>
                    Send Invitation
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

// ─── Edit Member Modal ────────────────────────────────────────────────────────

interface EditMemberModalProps {
  member: Member;
  onClose: () => void;
  onSaved: (updated: Partial<Member>) => void;
  departments: Department[];
}

function EditMemberModal({ member, onClose, onSaved, departments }: EditMemberModalProps) {
  const [form, setForm] = useState({
    role: member.role ?? "agent",
    department: member.department ?? "",
    status: member.status ?? "offline",
    phone: member.phone ?? "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/team/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok || data.error) { setError(data.error ?? "Failed to save."); return; }
      onSaved(form);
      onClose();
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000 }} />
      <div style={{ position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1001, pointerEvents: "none" }}>
        <div style={{ background: "white", borderRadius: 20, width: 440, boxShadow: "0 24px 64px rgba(15,23,42,.20)", pointerEvents: "all", overflow: "hidden" }}>
          <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Avatar name={member.name} size={36} />
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}>{member.name ?? "Unknown"}</div>
                <div style={{ fontSize: 12, color: "#94A3B8" }}>Edit member</div>
              </div>
            </div>
            <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid #E2E8F0", background: "white", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 18 }}>×</button>
          </div>
          <form onSubmit={handleSubmit} style={{ padding: "20px 24px 24px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>Role</label>
                <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", boxSizing: "border-box", background: "white" }}>
                  {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>Status</label>
                <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", boxSizing: "border-box", background: "white" }}>
                  <option value="online">Online</option>
                  <option value="away">Away</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>Department</label>
              <select value={form.department} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", boxSizing: "border-box", background: "white" }}>
                <option value="">No department</option>
                {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>Phone</label>
              <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="+353 87 123 4567" style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", boxSizing: "border-box" }} />
            </div>
            {error && <div style={{ marginBottom: 14, padding: "10px 14px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, fontSize: 13, color: "#DC2626" }}>{error}</div>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button type="button" onClick={onClose} style={{ height: 38, padding: "0 18px", borderRadius: 9, border: "1px solid #E2E8F0", background: "white", fontSize: 13, fontWeight: 600, color: "#475569", cursor: "pointer" }}>Cancel</button>
              <button type="submit" disabled={loading} style={{ height: 38, padding: "0 20px", borderRadius: 9, border: "none", background: loading ? "#A7F3D0" : "#10B981", fontSize: 13, fontWeight: 700, color: "white", cursor: loading ? "not-allowed" : "pointer" }}>
                {loading ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

// ─── Role Permission Edit Modal ────────────────────────────────────────────────

interface RoleEditModalProps {
  role: typeof ROLES[0];
  memberCount: number;
  onClose: () => void;
}

// Map display label → DB permission key
const PERM_TO_KEY: Record<string, string> = {
  Dashboard: "dashboard", Analytics: "analytics", Leads: "leads",
  Pipeline: "pipeline", Calendar: "calendar", Properties: "properties",
  Inbox: "inbox", Tasks: "tasks", Settings: "settings", Team: "team",
};

function RoleEditModal({ role, memberCount, onClose }: RoleEditModalProps) {
  const [perms, setPerms] = useState<string[]>(role.permissions);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  function toggle(perm: string) {
    if (role.id === "owner") return; // owner permissions are immutable
    setPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    // Convert array of labels to DB permissions object
    const permObj: Record<string, boolean> = {};
    ALL_PERMISSIONS.forEach(p => {
      permObj[PERM_TO_KEY[p]] = perms.includes(p);
    });
    try {
      const res = await fetch("/api/team/permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleId: role.id, permissions: permObj }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Failed to save");
      } else {
        setSaved(true);
        // Invalidate permission cache so sidebar updates
        if (typeof window !== "undefined") {
          // @ts-ignore
          window.__chipsen_perms_cache = null;
        }
        setTimeout(onClose, 800);
      }
    } catch {
      setError("Network error");
    }
    setSaving(false);
  }

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000 }} />
      <div style={{ position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1001, pointerEvents: "none" }}>
        <div style={{ background: "white", borderRadius: 20, width: 460, maxHeight: "80vh", overflowY: "auto", boxShadow: "0 24px 64px rgba(15,23,42,.20)", pointerEvents: "all" }}>
          <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid #F1F5F9", position: "sticky", top: 0, background: "white", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Edit {role.label} Permissions</span>
                <span style={{ fontSize: 12, fontWeight: 600, background: role.bg, color: role.color, padding: "2px 8px", borderRadius: 999 }}>{memberCount} member{memberCount !== 1 ? "s" : ""}</span>
              </div>
              <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>{role.description}</div>
            </div>
            <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid #E2E8F0", background: "white", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 18 }}>×</button>
          </div>
          <div style={{ padding: "18px 24px" }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.5 }}>Page Access</div>
            {ALL_PERMISSIONS.map((perm) => (
              <label
                key={perm}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #F8FAFC", cursor: "pointer" }}
              >
                <span style={{ fontSize: 14, color: "#0F172A", fontWeight: 500 }}>{perm}</span>
                <div
                  onClick={() => toggle(perm)}
                  style={{
                    width: 38,
                    height: 22,
                    borderRadius: 11,
                    background: perms.includes(perm) ? "#10B981" : "#E2E8F0",
                    position: "relative",
                    cursor: "pointer",
                    transition: "background 0.2s",
                    flexShrink: 0,
                  }}
                >
                  <div style={{ position: "absolute", top: 3, left: perms.includes(perm) ? 19 : 3, width: 16, height: 16, borderRadius: "50%", background: "white", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,.15)" }} />
                </div>
              </label>
            ))}
          </div>
          <div style={{ padding: "12px 24px 20px", borderTop: "1px solid #F1F5F9", display: "flex", gap: 10, justifyContent: "flex-end", position: "sticky", bottom: 0, background: "white" }}>
            <button onClick={onClose} style={{ height: 38, padding: "0 18px", borderRadius: 9, border: "1px solid #E2E8F0", background: "white", fontSize: 13, fontWeight: 600, color: "#475569", cursor: "pointer" }}>Cancel</button>
            {error && <span style={{ fontSize: 12, color: "#EF4444", flex: 1 }}>{error}</span>}
            <button
              onClick={handleSave}
              disabled={saving || role.id === "owner"}
              style={{ height: 38, padding: "0 20px", borderRadius: 9, border: "none", background: saved ? "#D1FAE5" : "#10B981", fontSize: 13, fontWeight: 700, color: saved ? "#059669" : "white", cursor: "pointer", opacity: saving ? 0.7 : 1 }}
            >
              {saved ? "✓ Saved!" : saving ? "Saving..." : "Save Permissions"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Actions Dropdown ─────────────────────────────────────────────────────────

// ─── Change Role Modal ────────────────────────────────────────────────────────

function ChangeRoleModal({ member, onClose, onSaved }: { member: Member; onClose: () => void; onSaved: (newRole: string) => void }) {
  const [selectedRole, setSelectedRole] = useState(member.role ?? "agent");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    if (selectedRole === member.role) { onClose(); return; }
    setSaving(true);
    setError("");
    const res = await fetch(`/api/team/members/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: selectedRole }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { setError(data.error ?? "Failed to update role"); return; }
    onSaved(selectedRole);
    onClose();
  }

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.45)", zIndex: 1000 }} />
      <div style={{ position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1001 }}>
        <div style={{ background: "white", borderRadius: 16, width: 380, padding: "24px", boxShadow: "0 24px 64px rgba(15,23,42,.20)" }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: "0 0 4px" }}>Change Role</h3>
          <p style={{ fontSize: 13, color: "#64748B", margin: "0 0 20px" }}>
            Changing <strong>{member.name}</strong>&apos;s role will immediately update their access.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
            {ROLES.filter(r => r.id !== "owner").map(role => (
              <label
                key={role.id}
                onClick={() => setSelectedRole(role.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                  borderRadius: 10, border: `2px solid ${selectedRole === role.id ? role.color : "#E2E8F0"}`,
                  background: selectedRole === role.id ? role.bg : "white",
                  cursor: "pointer", transition: "all 150ms",
                }}
              >
                <div style={{ width: 32, height: 32, borderRadius: 8, background: role.bg, display: "flex", alignItems: "center", justifyContent: "center", color: role.color, flexShrink: 0 }}>
                  {role.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "#0F172A" }}>{role.label}</p>
                  <p style={{ margin: "1px 0 0", fontSize: 11, color: "#94A3B8" }}>{role.description}</p>
                </div>
                <div style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${selectedRole === role.id ? role.color : "#CBD5E1"}`, background: selectedRole === role.id ? role.color : "white", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {selectedRole === role.id && <svg style={{ width: 10, height: 10, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                </div>
              </label>
            ))}
          </div>

          {error && <p style={{ fontSize: 12, color: "#EF4444", margin: "0 0 12px" }}>{error}</p>}

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <button onClick={onClose} style={{ height: 36, padding: "0 16px", borderRadius: 9, border: "1px solid #E2E8F0", background: "white", fontSize: 13, fontWeight: 600, color: "#475569", cursor: "pointer" }}>Cancel</button>
            <button onClick={handleSave} disabled={saving} style={{ height: 36, padding: "0 18px", borderRadius: 9, border: "none", background: "#10B981", color: "white", fontSize: 13, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1 }}>
              {saving ? "Saving..." : "Save Role"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Actions Dropdown ─────────────────────────────────────────────────────────

interface ActionsDropdownProps {
  member: Member;
  currentUserId: string;
  currentUserRole: string;
  onEdit: () => void;
  onDeactivate: () => void;
  onChangeRole: () => void;
}

function ActionsDropdown({ member, currentUserId, currentUserRole, onEdit, onDeactivate, onChangeRole }: ActionsDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const isSelf = member.id === currentUserId;
  const canChangeRole = ["owner", "manager"].includes(currentUserRole) && !isSelf && member.role !== "owner";
  const canDelete = currentUserRole === "owner" && !isSelf;

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid #E2E8F0", background: open ? "#F0FDF9" : "white", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 16, fontWeight: 700 }}
      >
        ···
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 6px)", right: 0, width: 170, background: "white", border: "1px solid #E2E8F0", borderRadius: 12, boxShadow: "0 8px 24px rgba(15,23,42,.12)", zIndex: 200, overflow: "hidden" }}>
          {[
            { label: "View Profile",  show: true,          action: () => { setOpen(false); } },
            { label: "Edit Member",   show: true,          action: () => { setOpen(false); onEdit(); } },
            { label: "Change Role",   show: canChangeRole, action: () => { setOpen(false); onChangeRole(); } },
          ].filter(i => i.show).map((item) => (
            <button
              key={item.label}
              onClick={item.action}
              style={{ display: "block", width: "100%", padding: "9px 14px", fontSize: 13, fontWeight: 500, color: "#475569", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#F8FAFC")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "")}
            >
              {item.label}
            </button>
          ))}
          {canDelete && (
            <>
              <div style={{ height: 1, background: "#F1F5F9", margin: "2px 0" }} />
              <button
                onClick={() => { setOpen(false); onDeactivate(); }}
                style={{ display: "block", width: "100%", padding: "9px 14px", fontSize: 13, fontWeight: 500, color: "#EF4444", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#FEF2F2")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "")}
              >
                Remove Member
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface TeamClientProps {
  currentUserId: string;
  currentUserRole: string;
  teamName?: string | null;
}

export default function TeamClient({ currentUserId, currentUserRole, teamName }: TeamClientProps) {
  const [activeTab, setActiveTab] = useState<TeamTab>("members");
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [loadingInvitations, setLoadingInvitations] = useState(true);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [changingRoleMember, setChangingRoleMember] = useState<Member | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [editingRole, setEditingRole] = useState<typeof ROLES[0] | null>(null);
  const [activitySearch, setActivitySearch] = useState("");
  const [activityPage, setActivityPage] = useState(1);

  const PAGE_SIZE = 8;

  // ── Live presence — who's actually online right now ──────────────────────────
  // PresenceTracker (in layout) owns the Supabase channel and dispatches
  // a "chipsen:presence" event whenever the online set changes.
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Read cached state immediately — PresenceTracker may have fired before we mounted
    const cached = (window as any).__chipsenPresenceIds;
    if (cached instanceof Set) setOnlineUserIds(new Set(cached));

    function handlePresence(e: Event) {
      const ids = (e as CustomEvent<{ ids: Set<string> }>).detail.ids;
      setOnlineUserIds(new Set(ids));
    }
    window.addEventListener("chipsen:presence", handlePresence);
    return () => window.removeEventListener("chipsen:presence", handlePresence);
  }, []);

  // Derive status: presence is the source of truth, DB status is the fallback
  function liveStatus(member: Member): string {
    return onlineUserIds.has(member.id) ? "online" : "offline";
  }

  // ── Data loading ────────────────────────────────────────────────────────────

  const loadMembers = useCallback(async () => {
    setLoadingMembers(true);
    try {
      const res = await fetch("/api/team/members");
      const data = await res.json() as { members: Member[] };
      setMembers(data.members ?? []);
    } catch {
      /* ignore */
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  const loadInvitations = useCallback(async () => {
    setLoadingInvitations(true);
    try {
      const res = await fetch("/api/team/invitations");
      const data = await res.json() as { invitations: Invitation[] };
      setInvitations(data.invitations ?? []);
    } catch {
      /* ignore */
    } finally {
      setLoadingInvitations(false);
    }
  }, []);

  const loadActivity = useCallback(async () => {
    setLoadingActivity(true);
    try {
      const res = await fetch("/api/team/activity");
      const data = await res.json() as { activity: ActivityItem[] };
      setActivity(data.activity ?? []);
    } catch {
      /* ignore */
    } finally {
      setLoadingActivity(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
    loadInvitations();
    loadActivity();
  }, [loadMembers, loadInvitations, loadActivity]);

  // ── Derived data ────────────────────────────────────────────────────────────

  const filtered = members.filter((m) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      (m.name ?? "").toLowerCase().includes(q) ||
      (m.department ?? "").toLowerCase().includes(q) ||
      (m.role ?? "").toLowerCase().includes(q);
    const matchesRole = !roleFilter || m.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const roleCounts: Record<string, number> = {};
  for (const m of members) {
    const r = m.role ?? "agent";
    roleCounts[r] = (roleCounts[r] ?? 0) + 1;
  }

  const onlineCount = members.filter((m) => onlineUserIds.has(m.id)).length;

  const filteredActivity = activity.filter((a) => {
    const q = activitySearch.toLowerCase();
    return (
      !q ||
      a.action.toLowerCase().includes(q) ||
      (a.object_name ?? "").toLowerCase().includes(q)
    );
  });
  const activityTotalPages = Math.max(1, Math.ceil(filteredActivity.length / PAGE_SIZE));
  const paginatedActivity = filteredActivity.slice((activityPage - 1) * PAGE_SIZE, activityPage * PAGE_SIZE);

  // ── Handlers ────────────────────────────────────────────────────────────────

  function handleMemberUpdated(id: string, update: Partial<Member>) {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...update } : m)));
  }

  async function handleDeactivate(id: string) {
    if (!confirm("Remove this member from the team?")) return;
    const res = await fetch(`/api/team/members/${id}`, { method: "DELETE" });
    if (res.ok) setMembers((prev) => prev.filter((m) => m.id !== id));
  }

  async function handleCancelInvitation(id: string) {
    const res = await fetch(`/api/team/invitations/${id}`, { method: "DELETE" });
    if (res.ok) setInvitations((prev) => prev.filter((inv) => inv.id !== id));
  }

  async function handleResendInvitation(id: string) {
    await fetch(`/api/team/invitations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "pending" }),
    });
  }

  // ── Tab list ────────────────────────────────────────────────────────────────

  const TABS: { id: TeamTab; label: string }[] = [
    { id: "members", label: "Members" },
    { id: "roles", label: "Roles & Permissions" },
    { id: "teams", label: "Teams" },
    { id: "activity", label: "Activity" },
  ];

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <style>{`
        @keyframes shimmer { 0%,100%{background-position:0% 50%} 50%{background-position:100% 50%} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
      `}</style>

      {/* Page header */}
      <div style={{ flexShrink: 0, background: "white", borderBottom: "1px solid #E2E8F0" }}>
        <div style={{ padding: "18px 28px 0", display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0F172A", margin: 0 }}>Team</h1>
            <p style={{ fontSize: 13, color: "#64748B", margin: "3px 0 0", fontWeight: 400 }}>
              Manage your team members, roles and permissions.
            </p>
          </div>
          <NavActions />
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 0, padding: "0 28px", marginTop: 14 }}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                height: 44,
                padding: "0 16px",
                background: "none",
                border: "none",
                borderBottom: activeTab === tab.id ? "2px solid #10B981" : "2px solid transparent",
                fontSize: 13,
                fontWeight: activeTab === tab.id ? 700 : 500,
                color: activeTab === tab.id ? "#10B981" : "#64748B",
                cursor: "pointer",
                marginBottom: -1,
                transition: "color 0.15s, border-color 0.15s",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 28px 32px" }}>

        {/* ── MEMBERS TAB ─────────────────────────────────────────────────── */}
        {activeTab === "members" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 20, alignItems: "start" }}>

            {/* LEFT */}
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

              {/* Stats */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
                <StatCard
                  label="Total Members"
                  value={loadingMembers ? "—" : members.length}
                  iconBg="#ECFDF5"
                  icon={<svg style={{ width: 20, height: 20, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>}
                />
                <StatCard
                  label="Invitations Sent"
                  value={loadingInvitations ? "—" : invitations.length}
                  iconBg="#F5F3FF"
                  icon={<svg style={{ width: 20, height: 20, color: "#8B5CF6" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 9v.906a2.25 2.25 0 01-1.183 1.981l-6.478 3.488M2.25 9v.906a2.25 2.25 0 001.183 1.981l6.478 3.488m8.839 2.51l-4.66-2.51m0 0l-1.023-.55a2.25 2.25 0 00-2.134 0l-1.022.55m0 0l-4.661 2.51m16.5 1.615a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V8.844a2.25 2.25 0 011.183-1.98l7.5-4.04a2.25 2.25 0 012.134 0l7.5 4.04a2.25 2.25 0 011.183 1.98V19.5z" /></svg>}
                />
                <StatCard
                  label="Roles"
                  value={ROLES.length}
                  iconBg="#EFF6FF"
                  icon={<svg style={{ width: 20, height: 20, color: "#3B82F6" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>}
                />
                <StatCard
                  label="Online Now"
                  value={loadingMembers ? "—" : onlineCount}
                  iconBg="#F0FDF4"
                  icon={
                    <div style={{ width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#22C55E", boxShadow: "0 0 0 3px #DCFCE7" }} />
                    </div>
                  }
                />
              </div>

              {/* Members table card */}
              <div style={{ background: "white", border: "1px solid #E2E8F0", borderRadius: 16, overflow: "hidden", boxShadow: "0 1px 4px rgba(15,23,42,.04)" }}>
                {/* Table header */}
                <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}>Team Members</div>
                    <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 1 }}>
                      {loadingMembers ? "Loading…" : `${filtered.length} member${filtered.length !== 1 ? "s" : ""}${roleFilter ? ` · ${roleFilter}` : ""}`}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    {/* Search */}
                    <div style={{ position: "relative" }}>
                      <svg style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", width: 14, height: 14, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
                      <input
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                        placeholder="Search members…"
                        style={{ height: 34, paddingLeft: 30, paddingRight: 12, borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", width: 180 }}
                      />
                    </div>
                    {/* Filter */}
                    <div style={{ position: "relative" }}>
                      <select
                        value={roleFilter ?? ""}
                        onChange={(e) => { setRoleFilter(e.target.value || null); setCurrentPage(1); }}
                        style={{ height: 34, padding: "0 28px 0 10px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, color: "#475569", outline: "none", background: "white", cursor: "pointer", appearance: "none" }}
                      >
                        <option value="">All roles</option>
                        {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                      </select>
                      <svg style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", width: 12, height: 12, color: "#94A3B8", pointerEvents: "none" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                    </div>
                  </div>
                </div>

                {/* Column headers */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 130px 140px 120px 48px", padding: "0 20px", height: 36, alignItems: "center", borderBottom: "1px solid #F8FAFC", background: "#FAFBFC" }}>
                  {["Member", "Role", "Team", "Last Active", "Status", ""].map((col) => (
                    <div key={col} style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: 0.4 }}>{col}</div>
                  ))}
                </div>

                {/* Rows */}
                {loadingMembers ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 120px 130px 140px 120px 48px", padding: "0 20px", height: 64, alignItems: "center", borderBottom: "1px solid #F8FAFC", gap: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Skeleton w={38} h={38} radius={999} />
                        <div><Skeleton w={100} h={12} /><div style={{ marginTop: 5 }}><Skeleton w={70} h={10} /></div></div>
                      </div>
                      <Skeleton w={70} h={22} radius={999} />
                      <Skeleton w={80} h={12} />
                      <Skeleton w={80} h={12} />
                      <Skeleton w={70} h={22} radius={999} />
                      <Skeleton w={30} h={30} radius={8} />
                    </div>
                  ))
                ) : paginated.length === 0 ? (
                  <div style={{ padding: "48px 24px", textAlign: "center" }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#475569", marginBottom: 4 }}>No members found</div>
                    <div style={{ fontSize: 12, color: "#94A3B8" }}>
                      {search || roleFilter ? "Try a different search or filter." : "Invite your first team member."}
                    </div>
                  </div>
                ) : (
                  paginated.map((member) => (
                    <div
                      key={member.id}
                      style={{ display: "grid", gridTemplateColumns: "1fr 120px 130px 140px 120px 48px", padding: "0 20px", height: 64, alignItems: "center", borderBottom: "1px solid #F8FAFC", gap: 0 }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "#FAFBFC")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "")}
                    >
                      {/* Member */}
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <Avatar name={member.name} size={38} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: 14, fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{member.name ?? "Unknown"}</span>
                            {member.id === currentUserId && (
                              <span style={{ fontSize: 10, fontWeight: 700, background: "#ECFDF5", color: "#059669", padding: "1px 6px", borderRadius: 999 }}>You</span>
                            )}
                          </div>
                          {(member.phone || member.department) && (
                            <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {member.phone || member.department}
                            </div>
                          )}
                        </div>
                      </div>
                      {/* Role */}
                      <div><RoleBadge role={member.role} /></div>
                      {/* Team */}
                      <div style={{ fontSize: 13, color: "#64748B" }}>{member.department || teamName || "—"}</div>
                      {/* Last Active */}
                      <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 13, color: "#64748B" }}>
                        {liveStatus(member) === "online" && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10B981", flexShrink: 0 }} />}
                        {liveStatus(member) === "online" ? "now" : timeAgo(member.last_active)}
                      </div>
                      {/* Status */}
                      <div><StatusBadge status={liveStatus(member)} /></div>
                      {/* Actions */}
                      <div style={{ display: "flex", justifyContent: "center" }}>
                        <ActionsDropdown
                          member={member}
                          currentUserId={currentUserId}
                          currentUserRole={currentUserRole}
                          onEdit={() => setEditingMember(member)}
                          onDeactivate={() => handleDeactivate(member.id)}
                          onChangeRole={() => setChangingRoleMember(member)}
                        />
                      </div>
                    </div>
                  ))
                )}

                {/* Pagination footer */}
                {!loadingMembers && filtered.length > 0 && (
                  <div style={{ padding: "12px 20px", borderTop: "1px solid #F8FAFC", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 12, color: "#94A3B8" }}>
                      Showing {(currentPage - 1) * PAGE_SIZE + 1} to{" "}
                      {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} members
                    </span>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        style={{ height: 30, width: 30, borderRadius: 7, border: "1px solid #E2E8F0", background: currentPage === 1 ? "#F8FAFC" : "white", cursor: currentPage === 1 ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748B", fontSize: 13, opacity: currentPage === 1 ? 0.4 : 1 }}
                      >
                        ‹
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          onClick={() => setCurrentPage(p)}
                          style={{ height: 30, minWidth: 30, borderRadius: 7, border: "1px solid", borderColor: p === currentPage ? "#10B981" : "#E2E8F0", background: p === currentPage ? "#ECFDF5" : "white", cursor: "pointer", fontSize: 12, fontWeight: p === currentPage ? 700 : 500, color: p === currentPage ? "#059669" : "#64748B" }}
                        >
                          {p}
                        </button>
                      ))}
                      <button
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        style={{ height: 30, width: 30, borderRadius: 7, border: "1px solid #E2E8F0", background: currentPage === totalPages ? "#F8FAFC" : "white", cursor: currentPage === totalPages ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748B", fontSize: 13, opacity: currentPage === totalPages ? 0.4 : 1 }}
                      >
                        ›
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Role overview */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
                {ROLES.map((role) => (
                  <button
                    key={role.id}
                    onClick={() => { setRoleFilter(roleFilter === role.id ? null : role.id); setCurrentPage(1); }}
                    style={{ background: "white", border: `1px solid ${roleFilter === role.id ? role.color : "#E2E8F0"}`, borderRadius: 14, padding: "14px 16px", cursor: "pointer", textAlign: "left", transition: "border-color 0.15s, box-shadow 0.15s", boxShadow: roleFilter === role.id ? `0 0 0 3px ${role.bg}` : "none" }}
                  >
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: role.bg, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10, color: role.color }}>{role.icon}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>{role.label}</div>
                    <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 3, lineHeight: 1.4 }}>{roleCounts[role.id] ?? 0} member{(roleCounts[role.id] ?? 0) !== 1 ? "s" : ""}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* RIGHT PANEL */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

              {/* Invite card */}
              <div style={{ background: "white", border: "1px solid #E2E8F0", borderRadius: 16, padding: 20, boxShadow: "0 1px 4px rgba(15,23,42,.04)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <svg style={{ width: 17, height: 17, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 9v.906a2.25 2.25 0 01-1.183 1.981l-6.478 3.488M2.25 9v.906a2.25 2.25 0 001.183 1.981l6.478 3.488m8.839 2.51l-4.66-2.51m0 0l-1.023-.55a2.25 2.25 0 00-2.134 0l-1.022.55m0 0l-4.661 2.51m16.5 1.615a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V8.844a2.25 2.25 0 011.183-1.98l7.5-4.04a2.25 2.25 0 012.134 0l7.5 4.04a2.25 2.25 0 011.183 1.98V19.5z" /></svg>
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>Invite Team Member</div>
                    <div style={{ fontSize: 12, color: "#94A3B8" }}>Add people to your workspace</div>
                  </div>
                </div>
                <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 14px", lineHeight: 1.5 }}>
                  Send an invitation link to colleagues to join your Chipsen workspace.
                </p>
                <button
                  onClick={() => setShowInviteModal(true)}
                  style={{ width: "100%", height: 38, borderRadius: 9, border: "none", background: "#10B981", fontSize: 13, fontWeight: 700, color: "white", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, marginBottom: 8 }}
                >
                  <svg style={{ width: 14, height: 14 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                  Invite Member
                </button>
                <button
                  onClick={() => setActiveTab("roles")}
                  style={{ width: "100%", height: 36, borderRadius: 9, border: "1px solid #E2E8F0", background: "white", fontSize: 13, fontWeight: 600, color: "#475569", cursor: "pointer" }}
                >
                  Manage Roles
                </button>
              </div>

              {/* Pending invitations */}
              {(invitations.length > 0 || loadingInvitations) && (
                <div style={{ background: "white", border: "1px solid #E2E8F0", borderRadius: 16, overflow: "hidden", boxShadow: "0 1px 4px rgba(15,23,42,.04)" }}>
                  <div style={{ padding: "14px 16px 10px", borderBottom: "1px solid #F8FAFC", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>Pending Invitations</div>
                    {invitations.length > 0 && <span style={{ fontSize: 11, fontWeight: 700, background: "#F5F3FF", color: "#8B5CF6", padding: "2px 8px", borderRadius: 999 }}>{invitations.length}</span>}
                  </div>
                  <div>
                    {loadingInvitations
                      ? Array.from({ length: 2 }).map((_, i) => (
                          <div key={i} style={{ padding: "12px 16px", borderBottom: "1px solid #F8FAFC", display: "flex", alignItems: "center", gap: 10 }}>
                            <Skeleton w={32} h={32} radius={999} />
                            <div><Skeleton w={100} h={11} /><div style={{ marginTop: 5 }}><Skeleton w={70} h={10} /></div></div>
                          </div>
                        ))
                      : invitations.slice(0, 5).map((inv) => (
                          <div key={inv.id} style={{ padding: "10px 16px", borderBottom: "1px solid #F8FAFC", display: "flex", alignItems: "center", gap: 10 }}>
                            <Avatar name={`${inv.first_name ?? ""} ${inv.last_name ?? ""}`.trim() || inv.email} size={32} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {inv.first_name || inv.last_name ? `${inv.first_name ?? ""} ${inv.last_name ?? ""}`.trim() : inv.email}
                              </div>
                              <div style={{ fontSize: 11, color: "#94A3B8" }}>{inv.email} · {formatDate(inv.created_at)}</div>
                            </div>
                            <RoleBadge role={inv.role} />
                            <div style={{ position: "relative" }}>
                              <InvitationActions
                                invId={inv.id}
                                onResend={() => handleResendInvitation(inv.id)}
                                onCancel={() => handleCancelInvitation(inv.id)}
                              />
                            </div>
                          </div>
                        ))}
                  </div>
                </div>
              )}

              {/* Activity feed */}
              <div style={{ background: "white", border: "1px solid #E2E8F0", borderRadius: 16, overflow: "hidden", boxShadow: "0 1px 4px rgba(15,23,42,.04)" }}>
                <div style={{ padding: "14px 16px 10px", borderBottom: "1px solid #F8FAFC", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>Team Activity</div>
                </div>
                <div>
                  {loadingActivity
                    ? Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} style={{ padding: "10px 16px", borderBottom: "1px solid #F8FAFC", display: "flex", alignItems: "center", gap: 10 }}>
                          <Skeleton w={32} h={32} radius={999} />
                          <div><Skeleton w={160} h={11} /><div style={{ marginTop: 5 }}><Skeleton w={60} h={10} /></div></div>
                        </div>
                      ))
                    : activity.length === 0
                    ? (
                      <div style={{ padding: "24px 16px", textAlign: "center" }}>
                        <div style={{ fontSize: 12, color: "#94A3B8" }}>No activity yet</div>
                      </div>
                    )
                    : activity.slice(0, 5).map((item) => {
                        const actor = members.find((m) => m.id === item.user_id);
                        return (
                          <div key={item.id} style={{ padding: "10px 16px", borderBottom: "1px solid #F8FAFC", display: "flex", alignItems: "flex-start", gap: 10 }}>
                            <Avatar name={actor?.name ?? null} size={30} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 12, color: "#0F172A", lineHeight: 1.4 }}>
                                <span style={{ fontWeight: 600 }}>{actor?.name ?? "Someone"}</span>{" "}
                                {item.action}
                                {item.object_name && <span style={{ color: "#64748B" }}> — {item.object_name}</span>}
                              </div>
                              <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>{timeAgo(item.created_at)}</div>
                            </div>
                          </div>
                        );
                      })}
                </div>
                {activity.length > 0 && (
                  <div style={{ padding: "10px 16px", borderTop: "1px solid #F8FAFC" }}>
                    <button onClick={() => setActiveTab("activity")} style={{ fontSize: 12, fontWeight: 600, color: "#10B981", background: "none", border: "none", cursor: "pointer" }}>
                      View all activity →
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── ROLES & PERMISSIONS TAB ─────────────────────────────────────── */}
        {activeTab === "roles" && (
          <div>
            <div style={{ marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Roles & Permissions</div>
                <div style={{ fontSize: 13, color: "#64748B", marginTop: 2 }}>Control what each role can access in Chipsen.</div>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {ROLES.map((role) => {
                const count = roleCounts[role.id] ?? 0;
                return (
                  <div key={role.id} style={{ background: "white", border: "1px solid #E2E8F0", borderRadius: 16, padding: "20px 22px", boxShadow: "0 1px 4px rgba(15,23,42,.04)" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 11, background: role.bg, display: "flex", alignItems: "center", justifyContent: "center", color: role.color }}>{role.icon}</div>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}>{role.label}</span>
                            <span style={{ fontSize: 11, fontWeight: 700, background: role.bg, color: role.color, padding: "2px 7px", borderRadius: 999 }}>{count}</span>
                          </div>
                          <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>{role.description}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => setEditingRole(role)}
                        style={{ height: 30, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer" }}
                      >
                        Edit
                      </button>
                    </div>
                    <div style={{ borderTop: "1px solid #F8FAFC", paddingTop: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 10 }}>Page Access</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {ALL_PERMISSIONS.map((perm) => {
                          const has = role.permissions.includes(perm);
                          return (
                            <span key={perm} style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 6, background: has ? role.bg : "#F8FAFC", color: has ? role.color : "#CBD5E1", border: `1px solid ${has ? "transparent" : "#E2E8F0"}` }}>
                              {perm}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── TEAMS TAB ───────────────────────────────────────────────────── */}
        {activeTab === "teams" && (
          <div>
            <div style={{ marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Teams & Departments</div>
                <div style={{ fontSize: 13, color: "#64748B", marginTop: 2 }}>Organise your team members into groups.</div>
              </div>
              <button
                style={{ height: 38, padding: "0 18px", borderRadius: 9, border: "none", background: "#10B981", fontSize: 13, fontWeight: 700, color: "white", cursor: "pointer", display: "flex", alignItems: "center", gap: 7 }}
              >
                <svg style={{ width: 14, height: 14 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                Create Team
              </button>
            </div>

            {departments.length === 0 ? (
              <div style={{ background: "white", border: "1px solid #E2E8F0", borderRadius: 16, padding: "60px 24px", textAlign: "center" }}>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                  <svg style={{ width: 24, height: 24, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" /></svg>
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", marginBottom: 6 }}>No teams yet</div>
                <div style={{ fontSize: 13, color: "#94A3B8", marginBottom: 20 }}>Create a team to organise your members by department or function.</div>
                <button
                  style={{ height: 38, padding: "0 20px", borderRadius: 9, border: "none", background: "#10B981", fontSize: 13, fontWeight: 700, color: "white", cursor: "pointer" }}
                >
                  Create your first team
                </button>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
                {departments.map((dept) => {
                  const deptMembers = members.filter((m) => m.department === dept.name);
                  const manager = members.find((m) => m.id === dept.manager_id);
                  return (
                    <div key={dept.id} style={{ background: "white", border: "1px solid #E2E8F0", borderRadius: 16, padding: "18px 20px" }}>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", marginBottom: 4 }}>{dept.name}</div>
                      {dept.description && <div style={{ fontSize: 12, color: "#64748B", marginBottom: 10 }}>{dept.description}</div>}
                      <div style={{ fontSize: 12, color: "#94A3B8", marginBottom: 10 }}>
                        {manager ? `Manager: ${manager.name}` : "No manager"}
                        {" · "}{deptMembers.length} member{deptMembers.length !== 1 ? "s" : ""}
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button style={{ height: 30, padding: "0 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer" }}>View</button>
                        <button style={{ height: 30, padding: "0 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer" }}>Edit</button>
                        <button style={{ height: 30, padding: "0 12px", borderRadius: 7, border: "1px solid #F1F5F9", background: "#F8FAFC", fontSize: 12, fontWeight: 600, color: "#94A3B8", cursor: "pointer" }}>Archive</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── ACTIVITY TAB ─────────────────────────────────────────────────── */}
        {activeTab === "activity" && (
          <div>
            <div style={{ marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Team Activity</div>
                <div style={{ fontSize: 13, color: "#64748B", marginTop: 2 }}>Full audit log of team actions.</div>
              </div>
              <div style={{ position: "relative" }}>
                <svg style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", width: 14, height: 14, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
                <input
                  value={activitySearch}
                  onChange={(e) => { setActivitySearch(e.target.value); setActivityPage(1); }}
                  placeholder="Search activity…"
                  style={{ height: 36, paddingLeft: 32, paddingRight: 12, borderRadius: 9, border: "1px solid #E2E8F0", fontSize: 13, color: "#0F172A", outline: "none", width: 220 }}
                />
              </div>
            </div>

            <div style={{ background: "white", border: "1px solid #E2E8F0", borderRadius: 16, overflow: "hidden" }}>
              {/* Column headers */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 160px 120px 80px", padding: "0 20px", height: 38, alignItems: "center", background: "#FAFBFC", borderBottom: "1px solid #F1F5F9" }}>
                {["User", "Action", "Object", "Date", "Time"].map((col) => (
                  <div key={col} style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: 0.4 }}>{col}</div>
                ))}
              </div>

              {loadingActivity
                ? Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 160px 120px 80px", padding: "0 20px", height: 56, alignItems: "center", borderBottom: "1px solid #F8FAFC" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}><Skeleton w={32} h={32} radius={999} /><Skeleton w={100} h={12} /></div>
                      <Skeleton w={140} h={12} />
                      <Skeleton w={100} h={12} />
                      <Skeleton w={80} h={12} />
                      <Skeleton w={50} h={12} />
                    </div>
                  ))
                : paginatedActivity.length === 0
                ? (
                  <div style={{ padding: "48px 24px", textAlign: "center" }}>
                    <div style={{ fontSize: 13, color: "#94A3B8" }}>No activity found</div>
                  </div>
                )
                : paginatedActivity.map((item) => {
                    const actor = members.find((m) => m.id === item.user_id);
                    const dt = new Date(item.created_at);
                    return (
                      <div
                        key={item.id}
                        style={{ display: "grid", gridTemplateColumns: "1fr 1fr 160px 120px 80px", padding: "0 20px", height: 56, alignItems: "center", borderBottom: "1px solid #F8FAFC" }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "#FAFBFC")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "")}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <Avatar name={actor?.name ?? null} size={32} />
                          <span style={{ fontSize: 13, fontWeight: 600, color: "#0F172A" }}>{actor?.name ?? "System"}</span>
                        </div>
                        <div style={{ fontSize: 13, color: "#475569" }}>{item.action}</div>
                        <div style={{ fontSize: 12, color: "#64748B", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {item.object_type && <span style={{ fontSize: 10, fontWeight: 600, background: "#F1F5F9", color: "#94A3B8", padding: "1px 5px", borderRadius: 4, marginRight: 5 }}>{item.object_type}</span>}
                          {item.object_name ?? item.object_id ?? "—"}
                        </div>
                        <div style={{ fontSize: 12, color: "#64748B" }}>{dt.toLocaleDateString("en-IE", { day: "numeric", month: "short", year: "numeric" })}</div>
                        <div style={{ fontSize: 12, color: "#94A3B8" }}>{dt.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" })}</div>
                      </div>
                    );
                  })}

              {/* Activity pagination */}
              {!loadingActivity && filteredActivity.length > PAGE_SIZE && (
                <div style={{ padding: "12px 20px", borderTop: "1px solid #F8FAFC", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, color: "#94A3B8" }}>
                    Showing {(activityPage - 1) * PAGE_SIZE + 1} to {Math.min(activityPage * PAGE_SIZE, filteredActivity.length)} of {filteredActivity.length} entries
                  </span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button onClick={() => setActivityPage((p) => Math.max(1, p - 1))} disabled={activityPage === 1} style={{ height: 30, width: 30, borderRadius: 7, border: "1px solid #E2E8F0", background: "white", cursor: activityPage === 1 ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748B", fontSize: 13, opacity: activityPage === 1 ? 0.4 : 1 }}>‹</button>
                    {Array.from({ length: activityTotalPages }, (_, i) => i + 1).map((p) => (
                      <button key={p} onClick={() => setActivityPage(p)} style={{ height: 30, minWidth: 30, borderRadius: 7, border: "1px solid", borderColor: p === activityPage ? "#10B981" : "#E2E8F0", background: p === activityPage ? "#ECFDF5" : "white", cursor: "pointer", fontSize: 12, fontWeight: p === activityPage ? 700 : 500, color: p === activityPage ? "#059669" : "#64748B" }}>{p}</button>
                    ))}
                    <button onClick={() => setActivityPage((p) => Math.min(activityTotalPages, p + 1))} disabled={activityPage === activityTotalPages} style={{ height: 30, width: 30, borderRadius: 7, border: "1px solid #E2E8F0", background: "white", cursor: activityPage === activityTotalPages ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748B", fontSize: 13, opacity: activityPage === activityTotalPages ? 0.4 : 1 }}>›</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ──────────────────────────────────────────────────────────── */}
      {showInviteModal && (
        <InviteModal
          onClose={() => setShowInviteModal(false)}
          onInvited={(inv) => setInvitations((prev) => [inv, ...prev])}
          departments={departments}
        />
      )}

      {editingMember && (
        <EditMemberModal
          member={editingMember}
          onClose={() => setEditingMember(null)}
          onSaved={(update) => {
            handleMemberUpdated(editingMember.id, update as Partial<Member>);
          }}
          departments={departments}
        />
      )}

      {editingRole && (
        <RoleEditModal
          role={editingRole}
          memberCount={roleCounts[editingRole.id] ?? 0}
          onClose={() => setEditingRole(null)}
        />
      )}

      {changingRoleMember && (
        <ChangeRoleModal
          member={changingRoleMember}
          onClose={() => setChangingRoleMember(null)}
          onSaved={(newRole) => {
            handleMemberUpdated(changingRoleMember.id, { role: newRole });
            setChangingRoleMember(null);
          }}
        />
      )}
    </>
  );
}

// ─── Invitation Actions Dropdown ──────────────────────────────────────────────

function InvitationActions({
  invId,
  onResend,
  onCancel,
}: {
  invId: string;
  onResend: () => void;
  onCancel: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);

  void invId;

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (btnRef.current && !btnRef.current.closest("[data-inv-menu]")?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  function handleOpen() {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setMenuPos({
      top: rect.bottom + 6,
      right: window.innerWidth - rect.right,
    });
    setOpen(v => !v);
  }

  return (
    <div data-inv-menu="1" style={{ position: "relative", display: "inline-block" }}>
      <button
        ref={btnRef}
        onClick={handleOpen}
        style={{ width: 26, height: 26, borderRadius: 7, border: "1px solid #E2E8F0", background: "white", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 13, fontWeight: 700 }}
      >
        ···
      </button>
      {open && (
        /* Render via fixed position so it escapes any overflow:hidden parent */
        <div
          style={{
            position: "fixed", top: menuPos.top, right: menuPos.right,
            width: 160, background: "white", border: "1px solid #E2E8F0",
            borderRadius: 10, boxShadow: "0 8px 24px rgba(15,23,42,.14)",
            zIndex: 9999, overflow: "hidden",
          }}
        >
          <button
            onClick={() => { setOpen(false); onResend(); }}
            style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "9px 14px", fontSize: 13, fontWeight: 500, color: "#475569", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
            onMouseEnter={e => (e.currentTarget.style.background = "#F8FAFC")}
            onMouseLeave={e => (e.currentTarget.style.background = "")}
          >
            <svg style={{ width: 13, height: 13 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" /></svg>
            Resend invitation
          </button>
          <div style={{ height: 1, background: "#F1F5F9" }} />
          <button
            onClick={() => { setOpen(false); onCancel(); }}
            style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "9px 14px", fontSize: 13, fontWeight: 500, color: "#EF4444", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
            onMouseEnter={e => (e.currentTarget.style.background = "#FEF2F2")}
            onMouseLeave={e => (e.currentTarget.style.background = "")}
          >
            <svg style={{ width: 13, height: 13 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            Cancel invitation
          </button>
        </div>
      )}
    </div>
  );
}
