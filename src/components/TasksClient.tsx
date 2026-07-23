"use client";

import { useState, useMemo, useEffect, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Lead {
  id: string;
  name: string;
  property?: string | null;
}

interface Task {
  id: string;
  user_id: string;
  title: string;
  description?: string | null;
  lead_id?: string | null;
  leads?: { id: string; name: string; property?: string | null } | null;
  type: string;
  priority: string;
  due_date?: string | null;
  owner_name?: string | null;
  status: string;
  created_at: string;
}

interface TasksClientProps {
  initialTasks: Task[];
  leads: Lead[];
  agentName: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const ITEMS_PER_PAGE = 12;

function getInitials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

const AVATAR_COLORS = [
  "#10B981", "#3B82F6", "#8B5CF6", "#F59E0B", "#EF4444",
  "#EC4899", "#14B8A6", "#F97316", "#6366F1",
];

function avatarColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

const ABBREVIATIONS: [RegExp, string][] = [
  [/\bBurgemeester\b/gi, "Burg."],
  [/\bWilhelminastraat\b/gi, "Wilhelminastr."],
  [/\bKoninginnestraat\b/gi, "Koninginnstr."],
  [/\bPrincessestraat\b/gi, "Princessestr."],
  [/\bStraat\b/gi, "str."],
  [/\bSingel\b/gi, "Singel"],
  [/\bPrins\b/gi, "Pr."],
  [/\bKoningin\b/gi, "Kon."],
];

function shortenAddress(text: string): string {
  let result = text;
  for (const [pattern, replacement] of ABBREVIATIONS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

function isToday(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
}

function isTomorrow(dateStr: string) {
  const d = new Date(dateStr);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate();
}

function isOverdue(dateStr: string, status: string) {
  if (status === "completed") return false;
  return new Date(dateStr) < new Date() && !isToday(dateStr);
}

function isWithin7Days(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const in7 = new Date();
  in7.setDate(now.getDate() + 7);
  return d > now && d <= in7 && !isToday(dateStr);
}

function formatDueDate(dateStr: string | null | undefined, status: string): { label: string; color: string; fontWeight?: string } {
  if (!dateStr) return { label: "—", color: "#CBD5E1" };
  if (isOverdue(dateStr, status)) return { label: formatDateLabel(new Date(dateStr)), color: "#DC2626", fontWeight: "600" };
  if (isToday(dateStr)) return { label: "Today", color: "#D97706", fontWeight: "600" };
  if (isTomorrow(dateStr)) return { label: "Tomorrow", color: "#475569", fontWeight: "500" };
  if (isWithin7Days(dateStr)) return { label: formatDateLabel(new Date(dateStr)), color: "#7C3AED", fontWeight: "500" };
  return { label: formatDateLabel(new Date(dateStr)), color: "#94A3B8", fontWeight: "400" };
}

function formatDateLabel(d: Date) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

// ─── Custom Checkbox ──────────────────────────────────────────────────────────
function CustomCheckbox({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <div
      onClick={e => { e.stopPropagation(); onChange(); }}
      style={{
        width: 18, height: 18, borderRadius: 5,
        border: checked ? "none" : "2px solid #CBD5E1",
        background: checked ? "#10B981" : "white",
        display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", flexShrink: 0, transition: "all 150ms ease",
      }}
    >
      {checked && (
        <svg style={{ width: 11, height: 11, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      )}
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function TypeBadge({ type }: { type: string }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    call:     { bg: "#ECFDF5", color: "#059669", label: "Call"     },
    email:    { bg: "#EFF6FF", color: "#2563EB", label: "Email"    },
    admin:    { bg: "#FFF7ED", color: "#D97706", label: "Admin"    },
    document: { bg: "#F5F3FF", color: "#7C3AED", label: "Document" },
    task:     { bg: "#F1F5F9", color: "#475569", label: "Task"     },
  };
  const t = map[type] ?? map.task;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center",
      background: t.bg, color: t.color,
      fontSize: 12, fontWeight: 600,
      padding: "4px 12px", height: 26, borderRadius: 9999,
      whiteSpace: "nowrap",
    }}>
      {t.label}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const map = {
    high:   { bg: "#FEF2F2", color: "#DC2626", label: "High",   dot: "#DC2626" },
    medium: { bg: "#FFF7ED", color: "#D97706", label: "Medium", dot: "#D97706" },
    low:    { bg: "#F1F5F9", color: "#64748B", label: "Low",    dot: "#64748B" },
  };
  const p = map[priority as keyof typeof map] ?? map.low;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
      background: p.bg, color: p.color,
      fontSize: 12, fontWeight: 600,
      width: 88, height: 26, borderRadius: 9999, flexShrink: 0,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: p.dot, flexShrink: 0 }} />
      {p.label}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map = {
    pending:     { bg: "#FFF7ED", color: "#D97706", label: "Pending",     dot: "#D97706" },
    in_progress: { bg: "#EFF6FF", color: "#2563EB", label: "In progress", dot: "#2563EB" },
    completed:   { bg: "#F0FDF4", color: "#16A34A", label: "Completed",   dot: "#16A34A" },
  };
  const s = map[status as keyof typeof map] ?? map.pending;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
      background: s.bg, color: s.color,
      fontSize: 12, fontWeight: 600,
      width: 108, height: 26, borderRadius: 9999, flexShrink: 0,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: s.dot, flexShrink: 0 }} />
      {s.label}
    </span>
  );
}

// ─── New Task Modal ────────────────────────────────────────────────────────────
function NewTaskModal({
  leads,
  onClose,
  onSave,
}: {
  leads: Lead[];
  onClose: () => void;
  onSave: (data: Partial<Task>) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [leadId, setLeadId] = useState("");
  const [type, setType] = useState("task");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  const inputClass = {
    width: "100%",
    border: "1px solid #E2E8F0",
    borderRadius: 12,
    padding: "10px 14px",
    fontSize: 14,
    outline: "none",
    background: "white",
    color: "#0F172A",
    boxSizing: "border-box" as const,
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    await onSave({ title, description, lead_id: leadId || undefined, type, priority, due_date: dueDate || undefined });
    setSaving(false);
    onClose();
  }

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 40 }} />
      <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 50, background: "white", borderRadius: 20, boxShadow: "0 20px 60px rgba(0,0,0,0.15)", width: "100%", maxWidth: 480, maxHeight: "90vh", overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {/* Header */}
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0F172A" }}>New Task</h2>
            <p style={{ margin: 0, marginTop: 2, fontSize: 13, color: "#64748B" }}>Add a new task to your list</p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, border: "none", background: "#F8FAFC", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748B" }}>
            <svg style={{ width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Title <span style={{ color: "#EF4444" }}>*</span></label>
            <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Call back Jan de Vries" required style={inputClass} />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Optional notes about this task" style={{ ...inputClass, resize: "none" }} />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Related Lead</label>
            <select value={leadId} onChange={(e) => setLeadId(e.target.value)} style={inputClass}>
              <option value="">No lead selected</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>{l.name}{l.property ? ` — ${l.property}` : ""}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} style={inputClass}>
                <option value="call">Call</option>
                <option value="email">Email</option>
                <option value="admin">Admin</option>
                <option value="document">Document</option>
                <option value="task">Task</option>
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} style={inputClass}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Due Date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={inputClass} />
          </div>
        </form>

        {/* Footer */}
        <div style={{ padding: "16px 24px", borderTop: "1px solid #F1F5F9", display: "flex", gap: 10 }}>
          <button type="button" onClick={onClose} style={{ flex: 1, height: 40, borderRadius: 12, border: "1px solid #E2E8F0", background: "white", color: "#475569", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
            Cancel
          </button>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); if (title.trim()) { setSaving(true); onSave({ title, description, lead_id: leadId || undefined, type, priority, due_date: dueDate || undefined }).then(() => { setSaving(false); onClose(); }); } }}
            disabled={saving || !title.trim()}
            style={{ flex: 1, height: 40, borderRadius: 12, border: "none", background: saving || !title.trim() ? "#A7F3D0" : "#10B981", color: "white", fontSize: 14, fontWeight: 600, cursor: saving || !title.trim() ? "not-allowed" : "pointer" }}
          >
            {saving ? "Creating…" : "Create Task"}
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Actions Menu ─────────────────────────────────────────────────────────────
function ActionsMenu({
  taskId,
  status,
  onEdit,
  onMarkComplete,
  onDelete,
}: {
  taskId: string;
  status: string;
  onEdit: () => void;
  onMarkComplete: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          width: 30, height: 30, borderRadius: 8,
          border: "1px solid #E2E8F0", background: "white",
          cursor: "pointer", display: "flex", alignItems: "center",
          justifyContent: "center", color: "#64748B",
          transition: "all 150ms ease",
        }}
      >
        <svg style={{ width: 14, height: 14 }} fill="currentColor" viewBox="0 0 20 20">
          <circle cx="10" cy="4" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="10" cy="16" r="1.5" />
        </svg>
      </button>
      {open && (
        <div style={{
          position: "absolute", right: 0, top: "calc(100% + 6px)",
          background: "white", border: "1px solid #E2E8F0",
          borderRadius: 12,
          boxShadow: "0 1px 3px rgba(15,23,42,.06), 0 8px 24px rgba(15,23,42,.04)",
          minWidth: 172, zIndex: 20, overflow: "hidden",
          padding: "4px",
        }}>
          <button
            onClick={() => { setOpen(false); onEdit(); }}
            style={{
              display: "flex", alignItems: "center", gap: 10,
              width: "100%", textAlign: "left", padding: "0 12px",
              height: 40, fontSize: 14, fontWeight: 500, color: "#0F172A",
              border: "none", background: "none", cursor: "pointer",
              borderRadius: 8, transition: "background 150ms ease",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "#F8FAFC")}
            onMouseLeave={e => (e.currentTarget.style.background = "none")}
          >
            <svg style={{ width: 15, height: 15, color: "#64748B", flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
            </svg>
            Edit
          </button>
          {status !== "completed" && (
            <button
              onClick={() => { setOpen(false); onMarkComplete(); }}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                width: "100%", textAlign: "left", padding: "0 12px",
                height: 40, fontSize: 14, fontWeight: 500,
                color: status === "completed" ? "#D97706" : "#10B981",
                border: "none", background: "none", cursor: "pointer",
                borderRadius: 8, transition: "background 150ms ease",
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "#F8FAFC")}
              onMouseLeave={e => (e.currentTarget.style.background = "none")}
            >
              <svg style={{ width: 15, height: 15, flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {status === "completed" ? "Reopen task" : "Mark complete"}
            </button>
          )}
          <div style={{ height: 1, background: "#F1F5F9", margin: "4px 0" }} />
          <button
            onClick={() => { setOpen(false); onDelete(); }}
            style={{
              display: "flex", alignItems: "center", gap: 10,
              width: "100%", textAlign: "left", padding: "0 12px",
              height: 40, fontSize: 14, fontWeight: 500, color: "#DC2626",
              border: "none", background: "none", cursor: "pointer",
              borderRadius: 8, transition: "background 150ms ease",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "#FEF2F2")}
            onMouseLeave={e => (e.currentTarget.style.background = "none")}
          >
            <svg style={{ width: 15, height: 15, flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function TasksClient({ initialTasks, leads, agentName }: TasksClientProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [filterOwner, setFilterOwner] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  // Tabs
  const [activeTab, setActiveTab] = useState("all");

  // Sort
  const [sort, setSort] = useState("due_date");

  // Pagination
  const [page, setPage] = useState(1);

  // Error
  const [error, setError] = useState("");

  useEffect(() => { setTasks(initialTasks); }, [initialTasks]);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [search, filterOwner, filterType, filterPriority, filterStatus, activeTab, sort]);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const today = useMemo(() => new Date(), []);
  const stats = useMemo(() => {
    const all = tasks.length;
    const dueToday = tasks.filter(t => t.due_date && isToday(t.due_date)).length;
    const upcoming = tasks.filter(t => t.due_date && isWithin7Days(t.due_date)).length;
    const overdue = tasks.filter(t => t.due_date && isOverdue(t.due_date, t.status)).length;
    const completed = tasks.filter(t => t.status === "completed").length;
    const completionRate = all > 0 ? Math.round((completed / all) * 100) : 0;
    return { all, dueToday, upcoming, overdue, completionRate };
  }, [tasks, today]);

  // ── Unique owners ──────────────────────────────────────────────────────────
  const owners = useMemo(() => Array.from(new Set(tasks.map(t => t.owner_name).filter(Boolean) as string[])).sort(), [tasks]);

  // ── Filter + sort ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let arr = [...tasks];

    // Tab filter
    if (activeTab === "mine") arr = arr.filter(t => t.owner_name === agentName);
    else if (activeTab === "assigned") arr = arr.filter(t => t.owner_name !== agentName);
    else if (activeTab === "completed") arr = arr.filter(t => t.status === "completed");

    // Toolbar filters
    if (search) {
      const q = search.toLowerCase();
      arr = arr.filter(t =>
        t.title.toLowerCase().includes(q) ||
        (t.description ?? "").toLowerCase().includes(q) ||
        (t.leads?.name ?? "").toLowerCase().includes(q) ||
        (t.leads?.property ?? "").toLowerCase().includes(q)
      );
    }
    if (filterOwner !== "all") arr = arr.filter(t => t.owner_name === filterOwner);
    if (filterType !== "all") arr = arr.filter(t => t.type === filterType);
    if (filterPriority !== "all") arr = arr.filter(t => t.priority === filterPriority);
    if (filterStatus !== "all") arr = arr.filter(t => t.status === filterStatus);

    // Sort
    if (sort === "due_date") {
      arr.sort((a, b) => {
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      });
    } else if (sort === "priority") {
      const pri = { high: 0, medium: 1, low: 2 };
      arr.sort((a, b) => (pri[a.priority as keyof typeof pri] ?? 1) - (pri[b.priority as keyof typeof pri] ?? 1));
    } else if (sort === "created_at") {
      arr.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else if (sort === "title") {
      arr.sort((a, b) => a.title.localeCompare(b.title));
    }

    return arr;
  }, [tasks, activeTab, search, filterOwner, filterType, filterPriority, filterStatus, sort, agentName]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // ── API calls ──────────────────────────────────────────────────────────────
  async function createTask(data: Partial<Task>) {
    const tempId = `temp-${Date.now()}`;
    const leadObj = data.lead_id ? leads.find(l => l.id === data.lead_id) : null;
    const tempTask: Task = {
      id: tempId,
      user_id: "",
      title: data.title ?? "",
      description: data.description,
      lead_id: data.lead_id,
      leads: leadObj ? { id: leadObj.id, name: leadObj.name, property: leadObj.property } : null,
      type: data.type ?? "task",
      priority: data.priority ?? "medium",
      due_date: data.due_date,
      owner_name: agentName,
      status: "pending",
      created_at: new Date().toISOString(),
    };
    setTasks(prev => [tempTask, ...prev]);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.error) {
        setTasks(prev => prev.filter(t => t.id !== tempId));
        setError(json.error);
      } else {
        setTasks(prev => prev.map(t => t.id === tempId ? { ...json.task, leads: tempTask.leads } : t));
      }
    } catch {
      setTasks(prev => prev.filter(t => t.id !== tempId));
      setError("Failed to create task.");
    }
  }

  async function patchTask(id: string, updates: Partial<Task>) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const json = await res.json();
      if (json.error) setError(json.error);
    } catch {
      setError("Failed to update task.");
    }
  }

  async function deleteTask(id: string) {
    setTasks(prev => prev.filter(t => t.id !== id));
    try {
      await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    } catch {
      setError("Failed to delete task.");
    }
  }

  function toggleComplete(id: string, currentStatus: string) {
    patchTask(id, { status: currentStatus === "completed" ? "pending" : "completed" });
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ padding: "32px", background: "#F8FAFC", minHeight: "100%" }}>

      {/* Error banner */}
      {error && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C",
          fontSize: 13, borderRadius: 12, padding: "10px 16px", marginBottom: 20,
        }}>
          <span>{error}</span>
          <button onClick={() => setError("")} style={{ background: "none", border: "none", cursor: "pointer", color: "#EF4444", fontSize: 16, lineHeight: 1 }}>✕</button>
        </div>
      )}

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ margin: 0, fontSize: 40, fontWeight: 700, letterSpacing: "-0.02em", color: "#0F172A", lineHeight: 1 }}>Tasks</h1>
        <p style={{ margin: 0, marginTop: 6, fontSize: 15, color: "#64748B" }}>Stay on top of your follow-ups and important tasks.</p>
      </div>

      {/* ── Stats Bar ──────────────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14, marginBottom: 24 }}>

        {/* All tasks */}
        <div style={{
          background: "white", borderRadius: 16, border: "1px solid #E2E8F0",
          padding: "24px 28px", display: "flex", alignItems: "center", gap: 16,
          boxShadow: "0 1px 3px rgba(15,23,42,.06), 0 8px 24px rgba(15,23,42,.04)",
          minWidth: 160,
        }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg style={{ width: 22, height: 22, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 32, fontWeight: 700, color: "#0F172A", lineHeight: 1 }}>{stats.all}</p>
            <p style={{ margin: 0, marginTop: 4, fontSize: 14, fontWeight: 600, color: "#0F172A" }}>All Tasks</p>
            <p style={{ margin: 0, marginTop: 2, fontSize: 12, color: "#94A3B8" }}>Total tasks</p>
          </div>
        </div>

        {/* Due today */}
        <div style={{
          background: "white", borderRadius: 16, border: "1px solid #E2E8F0",
          padding: "24px 28px", display: "flex", alignItems: "center", gap: 16,
          boxShadow: "0 1px 3px rgba(15,23,42,.06), 0 8px 24px rgba(15,23,42,.04)",
          minWidth: 160,
        }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "#FFF7ED", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg style={{ width: 22, height: 22, color: "#F59E0B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 32, fontWeight: 700, color: "#0F172A", lineHeight: 1 }}>{stats.dueToday}</p>
            <p style={{ margin: 0, marginTop: 4, fontSize: 14, fontWeight: 600, color: "#0F172A" }}>Due Today</p>
            <p style={{ margin: 0, marginTop: 2, fontSize: 12, color: stats.dueToday > 0 ? "#F59E0B" : "#94A3B8" }}>Tasks due today</p>
          </div>
        </div>

        {/* Upcoming */}
        <div style={{
          background: "white", borderRadius: 16, border: "1px solid #E2E8F0",
          padding: "24px 28px", display: "flex", alignItems: "center", gap: 16,
          boxShadow: "0 1px 3px rgba(15,23,42,.06), 0 8px 24px rgba(15,23,42,.04)",
          minWidth: 160,
        }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg style={{ width: 22, height: 22, color: "#3B82F6" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
            </svg>
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 32, fontWeight: 700, color: "#0F172A", lineHeight: 1 }}>{stats.upcoming}</p>
            <p style={{ margin: 0, marginTop: 4, fontSize: 14, fontWeight: 600, color: "#0F172A" }}>Upcoming</p>
            <p style={{ margin: 0, marginTop: 2, fontSize: 12, color: "#94A3B8" }}>Next 7 days</p>
          </div>
        </div>

        {/* Overdue */}
        <div style={{
          background: "white", borderRadius: 16, border: "1px solid #E2E8F0",
          padding: "24px 28px", display: "flex", alignItems: "center", gap: 16,
          boxShadow: "0 1px 3px rgba(15,23,42,.06), 0 8px 24px rgba(15,23,42,.04)",
          minWidth: 160,
        }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "#FFF1F2", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg style={{ width: 22, height: 22, color: "#EF4444" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
            </svg>
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 32, fontWeight: 700, color: "#0F172A", lineHeight: 1 }}>{stats.overdue}</p>
            <p style={{ margin: 0, marginTop: 4, fontSize: 14, fontWeight: 600, color: "#0F172A" }}>Overdue</p>
            <p style={{ margin: 0, marginTop: 2, fontSize: 12, color: stats.overdue > 0 ? "#EF4444" : "#94A3B8" }}>Needs attention</p>
          </div>
        </div>

        {/* Completion rate */}
        <div style={{
          background: "white", borderRadius: 16, border: "1px solid #E2E8F0",
          padding: "24px 28px", display: "flex", alignItems: "center", gap: 16,
          boxShadow: "0 1px 3px rgba(15,23,42,.06), 0 8px 24px rgba(15,23,42,.04)",
          minWidth: 160,
        }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "#F5F3FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg style={{ width: 22, height: 22, color: "#7C3AED" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
            </svg>
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 32, fontWeight: 700, color: "#0F172A", lineHeight: 1 }}>{stats.completionRate}%</p>
            <p style={{ margin: 0, marginTop: 4, fontSize: 14, fontWeight: 600, color: "#0F172A" }}>Completion</p>
            <p style={{ margin: 0, marginTop: 2, fontSize: 12, color: "#10B981" }}>This month</p>
          </div>
        </div>
      </div>

      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>

        {/* Search */}
        <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 360 }}>
          <svg style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", width: 15, height: 15, color: "#94A3B8", pointerEvents: "none" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks, leads, properties…"
            style={{
              height: 40, width: "100%", paddingLeft: 38, paddingRight: 14,
              borderRadius: 10, border: "1px solid #E2E8F0",
              background: "white", fontSize: 13, color: "#0F172A",
              outline: "none", boxSizing: "border-box",
            }}
          />
        </div>

        {/* Owner */}
        <select
          value={filterOwner}
          onChange={(e) => setFilterOwner(e.target.value)}
          style={{ height: 40, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E8F0", background: "white", fontSize: 13, color: "#475569", outline: "none", cursor: "pointer" }}
        >
          <option value="all">All agents</option>
          {owners.map(o => <option key={o} value={o}>{o}</option>)}
        </select>

        {/* Type */}
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          style={{ height: 40, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E8F0", background: "white", fontSize: 13, color: "#475569", outline: "none", cursor: "pointer" }}
        >
          <option value="all">All types</option>
          <option value="call">Call</option>
          <option value="email">Email</option>
          <option value="admin">Admin</option>
          <option value="document">Document</option>
          <option value="task">Task</option>
        </select>

        {/* Priority */}
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          style={{ height: 40, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E8F0", background: "white", fontSize: 13, color: "#475569", outline: "none", cursor: "pointer" }}
        >
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        {/* Status */}
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{ height: 40, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E8F0", background: "white", fontSize: 13, color: "#475569", outline: "none", cursor: "pointer" }}
        >
          <option value="all">All status</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In progress</option>
          <option value="completed">Completed</option>
        </select>

        {/* Filter button */}
        <button style={{
          height: 40, padding: "0 14px", borderRadius: 10,
          border: "1px solid #E2E8F0", background: "white",
          fontSize: 13, fontWeight: 500, color: "#475569",
          cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
        }}>
          <svg style={{ width: 14, height: 14 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
          </svg>
          Filter
        </button>

        {/* New Task button */}
        <button
          onClick={() => { setEditingTask(null); setShowModal(true); }}
          style={{
            height: 40, padding: "0 18px", borderRadius: 10,
            border: "none", background: "#10B981",
            color: "white", fontSize: 14, fontWeight: 600,
            cursor: "pointer", display: "flex", alignItems: "center", gap: 7,
            marginLeft: "auto", transition: "all 150ms ease",
          }}
        >
          <svg style={{ width: 14, height: 14 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Task
        </button>
      </div>

      {/* ── Tabs + Sort Row ─────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, borderBottom: "1px solid #E2E8F0" }}>
        {/* Tabs */}
        <div style={{ display: "flex", gap: 0 }}>
          {[
            { key: "all", label: "All tasks" },
            { key: "mine", label: "My tasks" },
            { key: "assigned", label: "Assigned to me" },
            { key: "completed", label: "Completed" },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: "0 16px",
                paddingBottom: 8,
                fontSize: 14,
                fontWeight: activeTab === tab.key ? 600 : 500,
                background: "none",
                border: "none",
                borderBottom: activeTab === tab.key ? "2px solid #10B981" : "2px solid transparent",
                color: activeTab === tab.key ? "#10B981" : "#64748B",
                cursor: "pointer",
                transition: "all 150ms ease",
                marginBottom: -1,
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 8 }}>
          <span style={{ fontSize: 13, color: "#64748B" }}>Sort by</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            style={{ height: 36, padding: "0 10px", borderRadius: 10, border: "1px solid #E2E8F0", background: "white", fontSize: 13, color: "#475569", outline: "none", cursor: "pointer" }}
          >
            <option value="due_date">Due date</option>
            <option value="priority">Priority</option>
            <option value="created_at">Created date</option>
            <option value="title">Title</option>
          </select>
          <button style={{ width: 36, height: 36, borderRadius: 10, border: "1px solid #E2E8F0", background: "white", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#475569" }}>
            <svg style={{ width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Task Table ──────────────────────────────────────────────────────── */}
      {(() => {
        // Single source of truth for column widths — header + rows share this exactly
        const COLS = "52px 1.4fr 1.1fr 0.75fr 0.75fr 0.9fr 1fr 0.9fr 52px";
        // Cell base style shared by header and rows
        const cell = (extra?: React.CSSProperties): React.CSSProperties => ({
          display: "flex", alignItems: "center", overflow: "hidden", ...extra,
        });

        return (
        <div style={{
          background: "white", borderRadius: 16,
          border: "1px solid #E2E8F0", overflow: "hidden",
          boxShadow: "0 1px 3px rgba(15,23,42,.06)", marginTop: 20,
        }}>

          {/* ── Header ── */}
          <div style={{ display: "grid", gridTemplateColumns: COLS, borderBottom: "1px solid #E2E8F0", background: "#FAFBFC" }}>
            {/* blank checkbox col */}
            <div style={{ ...cell(), padding: "0 16px", height: 44 }} />
            {/* Task — left */}
            <div style={{ ...cell(), padding: "0 16px 0 0", height: 44 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em" }}>Task</span>
            </div>
            {/* Related to — left */}
            <div style={{ ...cell(), padding: "0 16px", height: 44 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em" }}>Related to</span>
            </div>
            {/* Type — center */}
            <div style={{ ...cell({ justifyContent: "center" }), padding: "0 8px", height: 44 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em" }}>Type</span>
            </div>
            {/* Priority — center */}
            <div style={{ ...cell({ justifyContent: "center" }), padding: "0 8px", height: 44 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em" }}>Priority</span>
            </div>
            {/* Due date — left */}
            <div style={{ ...cell(), padding: "0 16px", height: 44 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em" }}>Due date</span>
            </div>
            {/* Agent — left */}
            <div style={{ ...cell(), padding: "0 16px", height: 44 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em" }}>Agent</span>
            </div>
            {/* Status — center */}
            <div style={{ ...cell({ justifyContent: "center" }), padding: "0 8px", height: 44 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em" }}>Status</span>
            </div>
            {/* blank actions col */}
            <div style={{ ...cell({ justifyContent: "center" }), height: 44 }} />
          </div>

          {/* ── Empty state ── */}
          {paginated.length === 0 && (
            <div style={{ padding: "80px 24px", textAlign: "center" }}>
              <div style={{ width: 56, height: 56, borderRadius: 16, background: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <svg style={{ width: 26, height: 26, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: "0 0 8px" }}>No tasks yet</p>
              <p style={{ fontSize: 14, color: "#64748B", margin: "0 0 20px" }}>Create your first task to stay on top of your follow-ups.</p>
              <button onClick={() => setShowModal(true)} style={{ height: 40, padding: "0 20px", borderRadius: 10, background: "#10B981", color: "white", fontSize: 14, fontWeight: 600, border: "none", cursor: "pointer" }}>
                + New Task
              </button>
            </div>
          )}

          {/* ── Rows ── */}
          {paginated.map((task) => {
            const dueFmt = formatDueDate(task.due_date, task.status);
            const isCompleted = task.status === "completed";
            const leadName = task.leads?.name ?? "";
            const leadProperty = task.leads?.property ?? "";
            const ROW_H = 76;

            return (
              <div
                key={task.id}
                style={{
                  display: "grid", gridTemplateColumns: COLS,
                  height: ROW_H,               // fixed — never grows
                  borderBottom: "1px solid #F1F5F9",
                  background: "white", transition: "background 150ms ease",
                  overflow: "hidden",           // clips content, enforces fixed height
                }}
                onMouseEnter={e => (e.currentTarget.style.background = "#FAFBFC")}
                onMouseLeave={e => (e.currentTarget.style.background = "white")}
              >
                {/* Checkbox — centered in 52px col */}
                <div style={{ ...cell({ justifyContent: "center" }), height: ROW_H }}>
                  <CustomCheckbox checked={isCompleted} onChange={() => toggleComplete(task.id, task.status)} />
                </div>

                {/* Task — left-aligned, text truncated */}
                <div style={{ ...cell(), height: ROW_H, padding: "0 16px 0 0", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: 0 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: isCompleted ? "#94A3B8" : "#0F172A", textDecoration: isCompleted ? "line-through" : "none", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", width: "100%" }}>
                    {task.title}
                  </p>
                  {task.description && (
                    <p style={{ margin: "3px 0 0", fontSize: 12, color: "#94A3B8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", width: "100%" }}>
                      {task.description}
                    </p>
                  )}
                </div>

                {/* Related to — avatar + stacked text, always same x */}
                <div style={{ ...cell({ gap: 10 }), height: ROW_H, padding: "0 16px" }}>
                  {leadName ? (
                    <>
                      <div style={{ width: 34, height: 34, borderRadius: "50%", background: avatarColor(leadName), display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "white", flexShrink: 0 }}>
                        {getInitials(leadName)}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{leadName}</p>
                        {leadProperty && <p style={{ margin: "2px 0 0", fontSize: 11, color: "#94A3B8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{shortenAddress(leadProperty)}</p>}
                      </div>
                    </>
                  ) : <span style={{ fontSize: 13, color: "#CBD5E1" }}>—</span>}
                </div>

                {/* Type — horizontally centered */}
                <div style={{ ...cell({ justifyContent: "center" }), height: ROW_H, padding: "0 8px" }}>
                  <TypeBadge type={task.type} />
                </div>

                {/* Priority — centered, fixed-width badge */}
                <div style={{ ...cell({ justifyContent: "center" }), height: ROW_H, padding: "0 8px" }}>
                  <PriorityBadge priority={task.priority} />
                </div>

                {/* Due date — left-aligned */}
                <div style={{ ...cell(), height: ROW_H, padding: "0 16px" }}>
                  <span style={{ fontSize: 13, color: dueFmt.color, fontWeight: dueFmt.fontWeight ?? "400", whiteSpace: "nowrap" }}>
                    {dueFmt.label}
                  </span>
                </div>

                {/* Agent — avatar + stacked name/role */}
                <div style={{ ...cell({ gap: 8 }), height: ROW_H, padding: "0 16px" }}>
                  {task.owner_name ? (
                    <>
                      <div style={{ width: 30, height: 30, borderRadius: "50%", background: avatarColor(task.owner_name), display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: "white", flexShrink: 0 }}>
                        {getInitials(task.owner_name)}
                      </div>
                      <div>
                        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap" }}>{task.owner_name}</p>
                        <p style={{ margin: "1px 0 0", fontSize: 11, color: "#94A3B8" }}>Agent</p>
                      </div>
                    </>
                  ) : <span style={{ fontSize: 13, color: "#CBD5E1" }}>—</span>}
                </div>

                {/* Status — centered */}
                <div style={{ ...cell({ justifyContent: "center" }), height: ROW_H, padding: "0 8px" }}>
                  <StatusBadge status={task.status} />
                </div>

                {/* Actions — centered */}
                <div style={{ ...cell({ justifyContent: "center" }), height: ROW_H }}>
                  <ActionsMenu
                    taskId={task.id}
                    status={task.status}
                    onEdit={() => { setEditingTask(task); setShowModal(true); }}
                    onMarkComplete={() => toggleComplete(task.id, task.status)}
                    onDelete={() => deleteTask(task.id)}
                  />
                </div>
              </div>
            );
          })}

          {/* Pagination footer */}
          {filtered.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 24px", borderTop: "1px solid #F1F5F9" }}>
              <p style={{ margin: 0, fontSize: 13, color: "#64748B" }}>
                Showing {Math.min((page - 1) * ITEMS_PER_PAGE + 1, filtered.length)}–{Math.min(page * ITEMS_PER_PAGE, filtered.length)} of {filtered.length} tasks
              </p>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid #E2E8F0", background: "white", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.4 : 1, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, color: "#475569" }}>‹</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const pageNum = i + 1;
                  return (
                    <button key={pageNum} onClick={() => setPage(pageNum)} style={{ width: 32, height: 32, borderRadius: 8, border: page === pageNum ? "none" : "1px solid #E2E8F0", background: page === pageNum ? "#10B981" : "white", color: page === pageNum ? "white" : "#475569", cursor: "pointer", fontSize: 13, fontWeight: page === pageNum ? 700 : 400, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {pageNum}
                    </button>
                  );
                })}
                <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid #E2E8F0", background: "white", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? 0.4 : 1, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, color: "#475569" }}>›</button>
              </div>
            </div>
          )}
        </div>
        );
      })()}

      {/* ── New / Edit Task Modal ────────────────────────────────────────────── */}
      {showModal && (
        <NewTaskModal
          leads={leads}
          onClose={() => { setShowModal(false); setEditingTask(null); }}
          onSave={async (data) => {
            if (editingTask) {
              await patchTask(editingTask.id, data);
            } else {
              await createTask(data);
            }
          }}
        />
      )}
    </div>
  );
}
