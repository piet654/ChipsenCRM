"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import FloatingDropdown from "./FloatingDropdown";
import ReasonLostModal from "./ReasonLostModal";

const STATUS_OPTIONS = ["new", "contacted", "appointment booked", "won", "lost"];

// ── Helper functions ──────────────────────────────────────────────────────────

function initials(name: string) {
  return (name ?? "")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const AVATAR_COLORS = [
  "bg-emerald-100 text-emerald-700",
  "bg-teal-100 text-teal-700",
  "bg-violet-100 text-violet-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-blue-100 text-blue-700",
];

function avatarColor(name: string) {
  let h = 0;
  for (let i = 0; i < (name ?? "").length; i++) {
    h = (name.charCodeAt(i) + ((h << 5) - h));
  }
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

function timeAgo(dateStr: string) {
  if (!dateStr) return "—";
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return `${Math.floor(d / 7)}w ago`;
}

// ── ScoreRing ─────────────────────────────────────────────────────────────────

function ScoreRing({ score }: { score: number | null }) {
  if (score == null) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 rounded-full border-2 border-[#E2E8F0] flex items-center justify-center">
          <span className="text-xs text-[#CBD5E1]">—</span>
        </div>
      </div>
    );
  }

  const pct = Math.min((score / 10) * 100, 100);
  const r = 16;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  const [ringColor, textColor, label] =
    score >= 7
      ? ["#10B981", "text-emerald-600", "High"]
      : score >= 6
      ? ["#F59E0B", "text-amber-600", "Med"]
      : score >= 5
      ? ["#F97316", "text-orange-600", "Low"]
      : ["#EF4444", "text-red-500", "Low"];

  return (
    <div className="flex items-center gap-2">
      <div className="relative w-10 h-10 flex-shrink-0">
        <svg width="40" height="40" viewBox="0 0 40 40" className="-rotate-90">
          <circle cx="20" cy="20" r={r} fill="none" stroke="#F1F5F9" strokeWidth="3" />
          <circle
            cx="20"
            cy="20"
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth="3"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[13px] font-bold text-[#0F172A]">
          {score}
        </span>
      </div>
      <span className={`text-[12px] font-semibold ${textColor}`}>{label}</span>
    </div>
  );
}

// ── StatusBadge ───────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const base = "px-3 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap";
  if (status === "won")
    return <span className={`${base} bg-emerald-50 text-emerald-700 border border-emerald-200`}>Won</span>;
  if (status === "contacted")
    return <span className={`${base} bg-amber-50 text-amber-700 border border-amber-200`}>Contacted</span>;
  if (status === "appointment booked")
    return <span className={`${base} bg-blue-50 text-blue-700 border border-blue-200`}>Appt. Booked</span>;
  if (status === "lost")
    return <span className={`${base} bg-red-50 text-red-600 border border-red-200`}>Lost</span>;
  return <span className={`${base} bg-slate-50 text-slate-600 border border-slate-200`}>New</span>;
}

// ── StatusSelect ──────────────────────────────────────────────────────────────

function StatusSelect({ current, onSave }: { current: string; onSave: (v: string, extra?: Record<string, string>) => void }) {
  const [open, setOpen] = useState(false);
  const [showLostModal, setShowLostModal] = useState(false);

  return (
    <>
      <FloatingDropdown
        open={open}
        onOpenChange={setOpen}
        minWidth={170}
        trigger={({ onClick }) => (
          <button onClick={onClick} className="cursor-pointer hover:opacity-80 transition">
            <StatusBadge status={current} />
          </button>
        )}
      >
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt}
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              if (opt === "lost") {
                // The ONE question we ask
                setShowLostModal(true);
              } else {
                onSave(opt);
              }
            }}
            className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition text-left ${
              current === opt ? "bg-slate-50 dark:bg-slate-800/50" : ""
            }`}
          >
            <StatusBadge status={opt} />
            {current === opt && (
              <svg className="w-4 h-4 text-slate-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
        ))}
      </FloatingDropdown>

      {showLostModal && (
        <ReasonLostModal
          onConfirm={(reason) => {
            onSave("lost", { lost_reason: reason });
            setShowLostModal(false);
          }}
          onCancel={() => setShowLostModal(false)}
        />
      )}
    </>
  );
}

// ── LeadRow ───────────────────────────────────────────────────────────────────

export default function LeadRow({
  lead,
  selected,
  avatarUrl,
  onToggle,
}: {
  lead: any;
  selected: boolean;
  avatarUrl?: string | null;
  onToggle: () => void;
}) {
  const router = useRouter();
  const [fields, setFields] = useState<Record<string, any>>({ ...lead });

  async function saveField(field: string, value: string, extra?: Record<string, string>) {
    setFields((prev) => ({ ...prev, [field]: value, ...extra }));
    await fetch("/api/update-lead-field", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId: lead.id, field, value }),
    });
    // Save any extra fields (e.g. lost_reason) as separate updates
    if (extra) {
      for (const [extraField, extraValue] of Object.entries(extra)) {
        await fetch("/api/update-lead-field", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId: lead.id, field: extraField, value: extraValue }),
        });
      }
    }
  }

  return (
    <tr
      onClick={() => router.push(`/leads/${lead.id}`)}
      className={`border-b transition-colors duration-150 cursor-pointer group ${
        selected
          ? "bg-[#F0FDF4] border-b-emerald-50"
          : "border-b-[#F8FAFC] hover:bg-[#FAFAFA]"
      }`}
    >
      {/* Checkbox */}
      <td className="pl-5 pr-3 py-5 w-12" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggle}
          className="w-4 h-4 rounded accent-[#10B981] cursor-pointer"
        />
      </td>

      {/* Lead — avatar + name + email + phone */}
      <td className="px-4 py-5 overflow-hidden">
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${avatarColor(fields.name ?? "")}`}
          >
            {fields.name ? initials(fields.name) : "?"}
          </div>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-[#0F172A] dark:text-slate-100 leading-tight">
              {fields.name || <span className="text-[#94A3B8] font-normal">No name</span>}
            </p>
            {fields.email && (
              <p className="text-[12px] text-[#64748B] mt-0.5 truncate max-w-[180px]">{fields.email}</p>
            )}
            {fields.phone && (
              <p className="text-[12px] text-[#94A3B8] mt-0.5 truncate max-w-[180px]">{fields.phone}</p>
            )}
          </div>
        </div>
      </td>

      {/* Score */}
      <td className="px-4 py-5 w-32">
        <ScoreRing score={fields.lead_score} />
      </td>

      {/* Status */}
      <td className="px-4 py-5 w-36" onClick={(e) => e.stopPropagation()}>
        <StatusSelect current={fields.status} onSave={(v, extra) => saveField("status", v, extra)} />
      </td>

      {/* Budget */}
      <td className="px-4 py-5 w-28">
        {fields.budget ? (
          <span className="text-[16px] font-bold text-[#0F172A]">
            €{Number(fields.budget).toLocaleString("en-IE")}
          </span>
        ) : (
          <span className="text-[#94A3B8]">—</span>
        )}
      </td>

      {/* Timeline */}
      <td className="px-4 py-5 w-28">
        <span className="text-[14px] text-[#475569]">
          {fields.timeline || <span className="text-[#CBD5E1]">—</span>}
        </span>
      </td>

      {/* Agent */}
      <td className="px-4 py-5 w-36">
        <div className="flex items-center gap-2.5">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fields.agent}
              className="w-9 h-9 rounded-full object-cover flex-shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300 flex-shrink-0">
              {initials(fields.agent ?? "")}
            </div>
          )}
          <div>
            <p className="text-[14px] font-semibold text-[#0F172A] dark:text-slate-100 leading-tight">
              {fields.agent || <span className="text-[#94A3B8] font-normal">—</span>}
            </p>
            <p className="text-[12px] text-[#94A3B8] mt-0.5">Agent</p>
          </div>
        </div>
      </td>

      {/* Added */}
      <td className="px-4 py-5 w-28">
        <span className="text-[13px] text-[#94A3B8]" suppressHydrationWarning>{timeAgo(lead.created_at)}</span>
      </td>

      {/* Actions (three-dot, hover only) */}
      <td className="px-4 py-5 w-12" onClick={(e) => e.stopPropagation()}>
        <button className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 w-8 h-8 rounded-lg flex items-center justify-center text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#475569]">
          <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
            <circle cx="12" cy="5" r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="12" cy="19" r="1.5" />
          </svg>
        </button>
      </td>
    </tr>
  );
}
