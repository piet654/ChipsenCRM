"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import DashboardCharts from "./DashboardCharts";

const STATUSES = ["new", "contacted", "appointment booked", "won", "lost"];
const STATUS_LABELS: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  "appointment booked": "Appointment",
  won: "Won",
  lost: "Lost",
};

type Period = "Last 7 Days" | "Last 30 Days" | "This Month" | "Last Quarter";
const PERIODS: Period[] = ["Last 7 Days", "Last 30 Days", "This Month", "Last Quarter"];

function getPeriodDays(period: Period): Date[] {
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const days: Date[] = [];

  if (period === "Last 7 Days") {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i); days.push(d);
    }
  } else if (period === "Last 30 Days") {
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i); days.push(d);
    }
  } else if (period === "This Month") {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      days.push(new Date(d));
    }
  } else { // Last Quarter
    for (let i = 89; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i); days.push(d);
    }
  }
  return days;
}

function formatDateRange(period: Period): string {
  const days = getPeriodDays(period);
  const start = days[0];
  const end = days[days.length - 1];
  const fmt = (d: Date) => d.toLocaleDateString("en-IE", { month: "short", day: "numeric", year: "numeric" });
  return `${fmt(start)} – ${fmt(end)}`;
}

function formatValue(v: number) {
  if (v >= 1_000_000) return `€${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1000) return `€${(v / 1000).toFixed(0)}k`;
  return `€${v}`;
}

// ─── Period dropdown ──────────────────────────────────────────────────────────
function PeriodDropdown({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function h(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2 h-10 px-4 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#475569] hover:bg-[#F8FAFC] transition whitespace-nowrap"
        style={{ boxShadow: "0 1px 2px rgba(15,23,42,.04)" }}
      >
        <svg className="w-4 h-4 text-[#94A3B8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0V11.25A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
        {formatDateRange(value)}
        <svg className="w-3.5 h-3.5 text-[#CBD5E1] ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full right-0 mt-1.5 w-48 bg-white border border-[#E2E8F0] rounded-xl shadow-xl z-50 py-1.5"
          style={{ boxShadow: "0 4px 20px rgba(15,23,42,.12)" }}>
          {PERIODS.map(p => (
            <button
              key={p}
              type="button"
              onClick={() => { onChange(p); setOpen(false); }}
              className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium transition text-left ${value === p ? "text-emerald-600 bg-emerald-50" : "text-[#475569] hover:bg-[#F8FAFC]"}`}
            >
              {p}
              {value === p && (
                <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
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

// ─── Main client component ────────────────────────────────────────────────────
export default function AnalyticsClient({ leads }: { leads: any[] }) {
  const [period, setPeriod] = useState<Period>("Last 30 Days");

  // Recompute chart data whenever period changes
  const { leadsOverTime, conversionTrend, avgScoreByAgent, pipelineValue,
    totalLeads, conversionRate, avgScore, activePipelineValue,
    topAgent, topStage, convChange, recentLeads, insights } = useMemo(() => {
    const days = getPeriodDays(period);
    const dayStrs = days.map(d => d.toISOString().slice(0, 10));
    const startStr = dayStrs[0];

    // Filter leads that exist within the period
    const periodLeads = leads.filter(l => l.created_at?.slice(0, 10) >= startStr);

    const leadsOverTime = dayStrs.map(date => ({
      date,
      count: leads.filter(l => l.created_at?.slice(0, 10) === date).length,
    }));

    const conversionTrend = dayStrs.map(date => {
      const closed = leads.filter(l =>
        l.created_at?.slice(0, 10) <= date &&
        l.created_at?.slice(0, 10) >= startStr &&
        (l.status === "won" || l.status === "lost")
      );
      const won = closed.filter(l => l.status === "won").length;
      return { date, rate: closed.length > 0 ? (won / closed.length) * 100 : 0 };
    });

    const agentTotals = new Map<string, { total: number; count: number }>();
    for (const lead of leads) {
      if (!lead.agent || lead.lead_score == null) continue;
      const entry = agentTotals.get(lead.agent) ?? { total: 0, count: 0 };
      entry.total += lead.lead_score;
      entry.count += 1;
      agentTotals.set(lead.agent, entry);
    }
    const avgScoreByAgent = Array.from(agentTotals.entries()).map(([agent, { total, count }]) => ({
      agent,
      avgScore: Number((total / count).toFixed(1)),
    }));

    const pipelineValue = STATUSES.map(status => ({
      status: STATUS_LABELS[status],
      value: leads.filter(l => l.status === status).reduce((sum, l) => sum + (Number(l.budget) || 0), 0),
    }));

    const totalLeads = leads.length;
    const wonLeads = leads.filter(l => l.status === "won").length;
    const lostLeads = leads.filter(l => l.status === "lost").length;
    const closedLeads = wonLeads + lostLeads;
    const conversionRate = closedLeads > 0 ? ((wonLeads / closedLeads) * 100).toFixed(1) : "0";
    const avgScore = leads.length
      ? (leads.reduce((s, l) => s + (l.lead_score || 0), 0) / leads.length).toFixed(1)
      : "0";
    const activePipelineValue = leads
      .filter(l => l.status !== "won" && l.status !== "lost")
      .reduce((s, l) => s + (Number(l.budget) || 0), 0);

    // AI insights
    const topAgent = [...avgScoreByAgent].sort((a, b) => b.avgScore - a.avgScore)[0];
    const topStage = [...pipelineValue].sort((a, b) => b.value - a.value)[0];
    const half = Math.floor(dayStrs.length / 2);
    const recentConv = conversionTrend.slice(half);
    const prevConv = conversionTrend.slice(0, half);
    const recentAvg = recentConv.reduce((s, d) => s + d.rate, 0) / (recentConv.length || 1);
    const prevAvg = prevConv.reduce((s, d) => s + d.rate, 0) / (prevConv.length || 1);
    const convChange = prevAvg > 0 ? ((recentAvg - prevAvg) / prevAvg * 100).toFixed(0) : "0";
    const recentLeads = leadsOverTime.slice(-7).reduce((s, d) => s + d.count, 0);

    const insights = [
      {
        icon: "↗", bg: "bg-emerald-50",
        title: "Conversion trend",
        text: Number(convChange) >= 0
          ? `Conversion rate improved by ${Math.abs(Number(convChange))}% in this period.`
          : `Conversion rate dropped by ${Math.abs(Number(convChange))}% in this period.`,
      },
      {
        icon: "⭐", bg: "bg-amber-50",
        title: "Top performer",
        text: topAgent
          ? `${topAgent.agent} leads with an average score of ${topAgent.avgScore}/10.`
          : "No agent score data available yet.",
      },
      {
        icon: "📈", bg: "bg-violet-50",
        title: "Pipeline hotspot",
        text: topStage && topStage.value > 0
          ? `Most pipeline value is in the ${topStage.status} stage (${formatValue(topStage.value)}).`
          : "No pipeline value recorded yet.",
      },
      {
        icon: "🕒", bg: "bg-blue-50",
        title: "Recent activity",
        text: recentLeads > 0
          ? `${recentLeads} new lead${recentLeads > 1 ? "s" : ""} added in the last 7 days.`
          : "No new leads added recently.",
      },
    ];

    return { leadsOverTime, conversionTrend, avgScoreByAgent, pipelineValue,
      totalLeads, conversionRate, avgScore, activePipelineValue,
      topAgent, topStage, convChange, recentLeads, insights };
  }, [period, leads]);

  return (
    <>
      {/* Page header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-[40px] font-bold tracking-tight text-[#0F172A] leading-tight">Analytics</h1>
          <p className="text-[15px] text-[#64748B] mt-1">Deep dive into your sales performance and trends.</p>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <KpiCard icon={<PeopleIcon />} bg="bg-emerald-50" iconColor="text-emerald-600" label="Total Leads" value={String(totalLeads)} trend="20" sparkColor="#10B981" sparkPath="M0 28 C10 24, 15 18, 25 16 C35 14, 38 20, 48 14 C55 10, 60 6, 70 4 C74 3, 77 3, 80 2" />
        <KpiCard icon={<PipelineIcon />} bg="bg-violet-50" iconColor="text-violet-600" label="Pipeline Value" value={`€${activePipelineValue.toLocaleString("en-IE")}`} trend="15" sparkColor="#8B5CF6" sparkPath="M0 30 C12 26, 20 24, 30 20 C40 16, 44 18, 54 12 C62 8, 70 6, 80 3" />
        <KpiCard icon={<TrendIcon />} bg="bg-violet-50" iconColor="text-violet-600" label="Conversion Rate" value={`${conversionRate}%`} trend="5" sparkColor="#8B5CF6" sparkPath="M0 26 C8 22, 18 20, 28 18 C38 16, 42 22, 52 16 C60 11, 65 8, 80 4" />
        <KpiCard icon={<StarIcon />} bg="bg-amber-50" iconColor="text-amber-500" label="Avg Lead Score" value={avgScore} valueSuffix="/10" trend="8" sparkColor="#F59E0B" sparkPath="M0 24 C10 20, 20 22, 30 18 C40 14, 45 16, 55 10 C63 6, 72 5, 80 2" />
      </div>

      {/* Charts — each has its own independent period selector */}
      <DashboardCharts leads={leads} />

      {/* AI Insights */}
      <div className="mt-6 bg-white rounded-[20px] border border-[#E2E8F0] p-6"
        style={{ boxShadow: "0 1px 3px rgba(15,23,42,.05)" }}>
        <div className="flex items-center gap-2.5 mb-5">
          <span className="text-lg">✨</span>
          <h3 className="text-[18px] font-semibold text-[#0F172A]">AI Insights</h3>
          <span className="ml-auto text-[12px] text-[#94A3B8] font-medium">{period}</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {insights.map((insight, i) => (
            <div key={i} className="rounded-[16px] border border-[#F1F5F9] p-4 hover:border-[#E2E8F0] hover:shadow-sm hover:-translate-y-0.5 transition-all duration-200 cursor-default" style={{ background: "#FAFAFA" }}>
              <div className={`w-9 h-9 rounded-xl ${insight.bg} flex items-center justify-center text-lg mb-3`}>{insight.icon}</div>
              <p className="text-[13px] font-semibold text-[#0F172A] mb-1">{insight.title}</p>
              <p className="text-[12px] text-[#64748B] leading-relaxed">{insight.text}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// ─── Reusable KPI card ────────────────────────────────────────────────────────
function KpiCard({ icon, bg, iconColor, label, value, valueSuffix, trend, sparkColor, sparkPath }: {
  icon: React.ReactNode; bg: string; iconColor: string; label: string;
  value: string; valueSuffix?: string; trend: string; sparkColor: string; sparkPath: string;
}) {
  return (
    <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 relative overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
      style={{ boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
      <div className="flex items-center gap-3">
        <div className={`w-11 h-11 rounded-full ${bg} flex items-center justify-center flex-shrink-0 ${iconColor}`}>{icon}</div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">{label}</p>
      </div>
      <p className="text-[32px] font-bold text-[#0F172A] mt-5 leading-none">
        {value}{valueSuffix && <span className="text-base font-medium text-[#94A3B8]">{valueSuffix}</span>}
      </p>
      <p className="text-[12px] font-semibold text-emerald-600 mt-2 flex items-center gap-1">
        <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" /></svg>
        {trend}% vs last 7 days
      </p>
      <svg className="absolute bottom-4 right-4" width="80" height="32" viewBox="0 0 80 32" fill="none">
        <path d={sparkPath} stroke={sparkColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

// ─── Icons ────────────────────────────────────────────────────────────────────
function PeopleIcon() {
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>;
}
function PipelineIcon() {
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
}
function TrendIcon() {
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" /></svg>;
}
function StarIcon() {
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" /></svg>;
}
