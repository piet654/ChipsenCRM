"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import {
  AreaChart, Area, BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LabelList,
} from "recharts";

// ─── Period helpers ───────────────────────────────────────────────────────────
type Period = "Last 7 Days" | "Last 30 Days" | "This Month" | "Last Quarter";
const PERIODS: Period[] = ["Last 7 Days", "Last 30 Days", "This Month", "Last Quarter"];

function getPeriodDayStrings(period: Period): string[] {
  const today = new Date();
  const days: string[] = [];

  if (period === "Last 7 Days") {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }
  } else if (period === "Last 30 Days") {
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }
  } else if (period === "This Month") {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      days.push(new Date(d).toISOString().slice(0, 10));
    }
  } else {
    for (let i = 89; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }
  }
  return days;
}

// ─── Period selector ──────────────────────────────────────────────────────────
function PeriodSelector({ value, onChange }: { value: Period; onChange: (v: Period) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-white border border-[#E2E8F0] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition whitespace-nowrap">
        {value}
        <svg className={`w-3 h-3 text-[#CBD5E1] transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-1 w-40 bg-white border border-[#E2E8F0] rounded-xl shadow-lg z-50 py-1"
          style={{ boxShadow: "0 4px 16px rgba(15,23,42,.10)" }}>
          {PERIODS.map(p => (
            <button key={p} type="button" onClick={() => { onChange(p); setOpen(false); }}
              className={`w-full text-left px-4 py-2 text-xs font-medium transition flex items-center justify-between ${value === p ? "text-emerald-600 bg-emerald-50" : "text-[#475569] hover:bg-[#F8FAFC]"}`}>
              {p}
              {value === p && (
                <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Premium tooltip ──────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label, unit = "", color = "#10B981" }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-3 shadow-xl" style={{ boxShadow: "0 8px 24px rgba(15,23,42,.12)" }}>
      <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wide mb-1">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
          <span className="text-[13px] font-bold text-[#0F172A]">
            {typeof p.value === "number" ? p.value.toFixed(p.dataKey === "rate" ? 1 : 0) : p.value}{unit}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Chart card wrapper ───────────────────────────────────────────────────────
function ChartCard({ title, subtitle, period, onPeriod, children }: {
  title: string; subtitle?: string; period: Period; onPeriod: (v: Period) => void; children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
      style={{ boxShadow: "0 1px 3px rgba(15,23,42,.05)" }}>
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-[18px] font-semibold text-[#0F172A] leading-tight">{title}</h3>
          {subtitle && <p className="text-[13px] text-[#64748B] mt-0.5">{subtitle}</p>}
        </div>
        <PeriodSelector value={period} onChange={onPeriod} />
      </div>
      {children}
    </div>
  );
}

// ─── Agent leaderboard ────────────────────────────────────────────────────────
function AgentLeaderboard({ data }: { data: { agent: string; avgScore: number }[] }) {
  const sorted = [...data].sort((a, b) => b.avgScore - a.avgScore);
  const max = Math.max(...sorted.map(d => d.avgScore), 10);
  const COLORS = ["bg-emerald-100 text-emerald-700", "bg-teal-100 text-teal-700", "bg-violet-100 text-violet-700", "bg-amber-100 text-amber-700", "bg-rose-100 text-rose-700"];

  function agentInitials(name: string) {
    return name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();
  }

  if (sorted.length === 0) {
    return <div className="flex items-center justify-center h-48 text-sm text-[#94A3B8]">No agent data yet</div>;
  }

  return (
    <div className="space-y-4 py-1">
      {sorted.map((item, i) => {
        const pct = Math.min((item.avgScore / max) * 100, 100);
        const scoreColor = item.avgScore >= 7 ? "#10B981" : item.avgScore >= 5 ? "#F59E0B" : "#EF4444";
        return (
          <div key={item.agent} className="flex items-center gap-4">
            <span className="w-5 text-[12px] font-bold text-[#CBD5E1] text-right flex-shrink-0">{i + 1}</span>
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${COLORS[i % COLORS.length]}`}>
              {agentInitials(item.agent)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1.5">
                <div>
                  <p className="text-[14px] font-semibold text-[#0F172A] leading-tight">{item.agent}</p>
                  <p className="text-[11px] text-[#94A3B8]">Agent</p>
                </div>
                <span className="text-[15px] font-bold ml-3 flex-shrink-0" style={{ color: scoreColor }}>{item.avgScore}</span>
              </div>
              <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${scoreColor}cc, ${scoreColor})` }} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function formatValue(v: number) {
  if (v >= 1_000_000) return `€${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1000) return `€${(v / 1000).toFixed(0)}k`;
  return `€${v}`;
}

const PIPELINE_COLORS: Record<string, string> = {
  New: "#3B82F6", Contacted: "#8B5CF6", Appointment: "#06B6D4", Won: "#10B981", Lost: "#F87171",
};

const STATUS_LABELS: Record<string, string> = {
  new: "New", contacted: "Contacted", "appointment booked": "Appointment", won: "Won", lost: "Lost",
};
const STATUSES = ["new", "contacted", "appointment booked", "won", "lost"];

// ─── Main component — accepts raw leads so each chart can compute independently ─
export default function DashboardCharts({ leads }: { leads: any[] }) {
  const [lPeriod, setLPeriod] = useState<Period>("Last 30 Days");
  const [cPeriod, setCPeriod] = useState<Period>("Last 30 Days");
  const [aPeriod, setAPeriod] = useState<Period>("This Month");
  const [pPeriod, setPPeriod] = useState<Period>("This Month");

  // Each chart computes its own data when its period changes
  const leadsOverTime = useMemo(() => {
    const days = getPeriodDayStrings(lPeriod);
    return days.map(date => ({ date, count: leads.filter(l => l.created_at?.slice(0, 10) === date).length }));
  }, [lPeriod, leads]);

  const conversionTrend = useMemo(() => {
    const days = getPeriodDayStrings(cPeriod);
    const startStr = days[0];
    return days.map(date => {
      const closed = leads.filter(l => l.created_at?.slice(0, 10) <= date && l.created_at?.slice(0, 10) >= startStr && (l.status === "won" || l.status === "lost"));
      const won = closed.filter(l => l.status === "won").length;
      return { date, rate: closed.length > 0 ? (won / closed.length) * 100 : 0 };
    });
  }, [cPeriod, leads]);

  const avgScoreByAgent = useMemo(() => {
    const agentTotals = new Map<string, { total: number; count: number }>();
    for (const lead of leads) {
      if (!lead.agent || lead.lead_score == null) continue;
      const entry = agentTotals.get(lead.agent) ?? { total: 0, count: 0 };
      entry.total += lead.lead_score;
      entry.count += 1;
      agentTotals.set(lead.agent, entry);
    }
    return Array.from(agentTotals.entries()).map(([agent, { total, count }]) => ({
      agent, avgScore: Number((total / count).toFixed(1)),
    }));
  }, [aPeriod, leads]); // aPeriod in deps to recalculate on period change (all-time for now, period can filter if needed)

  const pipelineValue = useMemo(() => {
    return STATUSES.map(status => ({
      status: STATUS_LABELS[status],
      value: leads.filter(l => l.status === status).reduce((sum, l) => sum + (Number(l.budget) || 0), 0),
    }));
  }, [pPeriod, leads]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

      <ChartCard title="Leads Over Time" subtitle="New leads added per day" period={lPeriod} onPeriod={setLPeriod}>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={leadsOverTime} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="leadsLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#10b981" /><stop offset="100%" stopColor="#0d9488" />
              </linearGradient>
              <linearGradient id="leadsArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.15} /><stop offset="100%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="0" stroke="#F1F5F9" horizontal vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={(d) => d.slice(5)} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} allowDecimals={false} axisLine={false} tickLine={false} />
            <Tooltip content={(props) => <ChartTooltip {...props} color="#10B981" />} />
            <Area type="monotone" dataKey="count" stroke="url(#leadsLine)" fill="url(#leadsArea)" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: "#10B981", stroke: "white", strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Conversion Rate" subtitle="% of closed leads that were won" period={cPeriod} onPeriod={setCPeriod}>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={conversionTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="convLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7C3AED" /><stop offset="100%" stopColor="#6D28D9" />
              </linearGradient>
              <linearGradient id="convArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.12} /><stop offset="100%" stopColor="#7C3AED" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="0" stroke="#F1F5F9" horizontal vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={(d) => d.slice(5)} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} unit="%" axisLine={false} tickLine={false} />
            <Tooltip content={(props) => <ChartTooltip {...props} color="#7C3AED" unit="%" />} />
            <Area type="monotone" dataKey="rate" stroke="url(#convLine)" fill="url(#convArea)" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: "#7C3AED", stroke: "white", strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Agent Leaderboard" subtitle="Average AI lead score per agent" period={aPeriod} onPeriod={setAPeriod}>
        <AgentLeaderboard data={avgScoreByAgent} />
      </ChartCard>

      <ChartCard title="Pipeline by Stage" subtitle="Total budget value per lead status" period={pPeriod} onPeriod={setPPeriod}>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={pipelineValue} margin={{ top: 24, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="0" stroke="#F1F5F9" horizontal vertical={false} />
            <XAxis dataKey="status" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={formatValue} axisLine={false} tickLine={false} />
            <Tooltip content={(props: any) => {
              if (!props.active || !props.payload?.length) return null;
              const { status, value } = props.payload[0].payload;
              return (
                <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-3" style={{ boxShadow: "0 8px 24px rgba(15,23,42,.12)" }}>
                  <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wide mb-1">{status}</p>
                  <p className="text-[14px] font-bold text-[#0F172A]">{formatValue(value)}</p>
                </div>
              );
            }} />
            <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={52}>
              <LabelList dataKey="value" position="top" formatter={(v: any) => formatValue(Number(v))}
                style={{ fontSize: 11, fontWeight: 600, fill: "#64748B" }} />
              {pipelineValue.map((entry) => (
                <Cell key={entry.status} fill={PIPELINE_COLORS[entry.status] ?? "#94A3B8"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

    </div>
  );
}
