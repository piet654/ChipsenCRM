"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useRouter } from "next/navigation";

const TEMP_STYLES: Record<string, string> = {
  Hot: "bg-red-100 text-red-600 border border-red-200",
  Warm: "bg-orange-100 text-orange-600 border border-orange-200",
  Cold: "bg-sky-100 text-sky-600 border border-sky-200",
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return `${Math.floor(d / 7)}w ago`;
}

function ScoreRing({ score }: { score: number | null }) {
  if (score == null) return null;
  const r = 13, circ = 2 * Math.PI * r;
  const pct = Math.min((score / 10) * 100, 100);
  const offset = circ - (pct / 100) * circ;
  const color = score >= 7 ? "#10B981" : score >= 5 ? "#F59E0B" : "#EF4444";
  return (
    <div className="relative w-8 h-8 flex-shrink-0">
      <svg width="32" height="32" viewBox="0 0 32 32" className="-rotate-90">
        <circle cx="16" cy="16" r={r} fill="none" stroke="#F1F5F9" strokeWidth="2.5" />
        <circle cx="16" cy="16" r={r} fill="none" stroke={color} strokeWidth="2.5"
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#0F172A]">{score}</span>
    </div>
  );
}

function initials(name: string) {
  return (name ?? "").split(" ").filter(Boolean).map(p => p[0]).slice(0, 2).join("").toUpperCase();
}
const AVATAR_COLORS = ["bg-emerald-100 text-emerald-700","bg-teal-100 text-teal-700","bg-violet-100 text-violet-700","bg-amber-100 text-amber-700","bg-rose-100 text-rose-700"];
function avatarColor(name: string) {
  let h = 0; for (let i = 0; i < (name ?? "").length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

export default function KanbanCard({
  lead, avatarUrl, isOverlay = false,
}: {
  lead: any; avatarUrl?: string | null; isOverlay?: boolean;
}) {
  const router = useRouter();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: String(lead.id),
    data: { status: lead.status },
  });

  const style = isOverlay ? { transform: "rotate(2deg)" } : { transform: CSS.Translate.toString(transform) };
  const budget = lead.budget ? `€${Number(lead.budget).toLocaleString("en-IE")}` : null;

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={{ ...style, boxShadow: isOverlay ? undefined : "0 1px 3px rgba(15,23,42,.06)" }}
      {...(isOverlay ? {} : { ...listeners, ...attributes })}
      onClick={() => router.push(`/leads/${lead.id}`)}
      className={`bg-white rounded-xl border select-none transition-all ${
        isOverlay
          ? "shadow-2xl border-emerald-200 ring-2 ring-emerald-300 cursor-grabbing"
          : isDragging
          ? "opacity-0"
          : "border-[#E2E8F0] cursor-grab active:cursor-grabbing hover:shadow-md hover:border-slate-200"
      }`}
    >
      <div className="p-4">
        {/* Name + score */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <p className="font-semibold text-[#0F172A] text-[15px] leading-snug">{lead.name}</p>
          <ScoreRing score={lead.lead_score} />
        </div>

        {/* Temperature + budget */}
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          {lead.temperature && (
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${TEMP_STYLES[lead.temperature] ?? "bg-slate-100 text-slate-600 border border-slate-200"}`}>
              {lead.temperature}
            </span>
          )}
          {budget && (
            <span className="text-[13px] font-bold text-[#0F172A]">{budget}</span>
          )}
        </div>

        {/* Phone */}
        {lead.phone && (
          <div className="flex items-center gap-1.5 mb-1.5">
            <svg className="w-3.5 h-3.5 text-[#94A3B8] flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
            </svg>
            <span className="text-[12px] text-[#64748B] truncate">{lead.phone}</span>
          </div>
        )}

        {/* Property / location */}
        {lead.property && (
          <div className="flex items-start gap-1.5 mb-1.5">
            <svg className="w-3.5 h-3.5 text-[#94A3B8] flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
            <span className="text-[12px] text-[#64748B] line-clamp-2 leading-relaxed">{lead.property}</span>
          </div>
        )}
      </div>

      {/* Agent + time ago */}
      {lead.agent && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-[#F8FAFC]">
          <div className="flex items-center gap-2">
            {avatarUrl ? (
              <img src={avatarUrl} alt={lead.agent} className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
            ) : (
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0 ${avatarColor(lead.agent)}`}>
                {initials(lead.agent)}
              </div>
            )}
            <span className="text-[12px] text-[#64748B] font-medium">{lead.agent}</span>
          </div>
          {lead.created_at && (
            <span className="text-[11px] text-[#94A3B8]" suppressHydrationWarning>{timeAgo(lead.created_at)}</span>
          )}
        </div>
      )}
    </div>
  );
}
