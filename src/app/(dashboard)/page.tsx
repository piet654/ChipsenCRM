import Link from "next/link";
import { getCurrentUserProfile } from "@/lib/data/profile";
import { getLeads } from "@/lib/data/leads";
import { getProperties } from "@/lib/data/properties";
import { getAppointments } from "@/lib/data/appointments";
import FocusPanel from "@/components/FocusPanel";
import SetupAssistant from "@/components/SetupAssistant";
import type { Lead, Property, Appointment } from "@/types";

function initials(name: string) {
  return (name ?? "?").split(" ").filter(Boolean).map((p: string) => p[0]).slice(0, 2).join("").toUpperCase();
}

function Sparkline({ data, color = "#10B981" }: { data: number[]; color?: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const W = 80; const H = 32;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * W},${H - ((v - min) / range) * H}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-20 h-8 flex-shrink-0">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function timeAgo(dateString: string) {
  const diff = Date.now() - new Date(dateString).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const AVATAR_COLORS = [
  "bg-emerald-100 text-emerald-700",
  "bg-teal-100 text-teal-700",
  "bg-violet-100 text-violet-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
];

function avatarColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    new: "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
    contacted: "bg-yellow-100 text-yellow-700",
    "appointment booked": "bg-blue-100 text-blue-700",
    won: "bg-emerald-100 text-emerald-700",
    lost: "bg-red-100 text-red-700",
    qualified: "bg-teal-100 text-teal-700",
  };
  const label = status === "appointment booked" ? "Appt. Booked" : status.charAt(0).toUpperCase() + status.slice(1);
  return <span className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${map[status] ?? "bg-slate-100 text-slate-600"}`}>{label}</span>;
}

export default async function DashboardPage() {
  const [{ user, profile }, leads, properties, appointments] = await Promise.all([
    getCurrentUserProfile(),
    getLeads(),
    getProperties(),
    getAppointments(),
  ]);

  const displayName = profile?.name ?? (user?.user_metadata?.name as string | undefined) ?? user?.email ?? "there";
  const firstName = displayName.split(" ")[0];
  const allLeads: Lead[] = [...leads].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const allProps: Property[] = properties;

  const totalLeads = allLeads.length;
  const totalProperties = allProps.filter((p) => p.status === "available").length;
  const wonLeads = allLeads.filter((l) => l.status === "won").length;
  const lostLeads = allLeads.filter((l) => l.status === "lost").length;
  const closedLeads = wonLeads + lostLeads;
  const conversionRate = closedLeads > 0 ? ((wonLeads / closedLeads) * 100).toFixed(1) : "0";
  const activePipelineValue = allLeads
    .filter((l) => l.status !== "won" && l.status !== "lost")
    .reduce((s, l) => s + (Number(l.budget) || 0), 0);

  const today = new Date(); today.setHours(23, 59, 59, 999);
  const days7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() - (6 - i)); return d;
  });

  function dailyCounts(items: any[]) {
    return days7.map((day) => {
      const s = new Date(day); s.setHours(0, 0, 0, 0);
      const e = new Date(day); e.setHours(23, 59, 59, 999);
      return items.filter((i) => { const d = new Date(i.created_at); return d >= s && d <= e; }).length;
    });
  }

  function trend7(items: any[]) {
    const ago7 = new Date(today); ago7.setDate(ago7.getDate() - 7);
    const ago14 = new Date(today); ago14.setDate(ago14.getDate() - 14);
    const recent = items.filter((i) => new Date(i.created_at) >= ago7).length;
    const prev = items.filter((i) => { const d = new Date(i.created_at); return d >= ago14 && d < ago7; }).length;
    if (prev === 0) return recent > 0 ? 100 : 0;
    return Math.round(((recent - prev) / prev) * 100);
  }

  const leadSparkline = dailyCounts(allLeads);
  const propSparkline = dailyCounts(allProps);
  const leadTrend = trend7(allLeads);
  const propTrend = trend7(allProps);

  const recentLeads = allLeads.slice(0, 5);
  const recentProperties = allProps.slice(0, 3);
  const twoDaysFromNow = new Date(); twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2); twoDaysFromNow.setHours(23, 59, 59, 999);
  const upcomingAppointments = (appointments ?? [])
    .filter((a) => { const w = new Date(a.scheduled_at); return w >= new Date() && w <= twoDaysFromNow; })
    .slice(0, 3);
  const priorityLeads = allLeads
    .filter((l) => l.status !== "won" && l.status !== "lost")
    .sort((a, b) => {
      // Scored leads first, sorted by score desc; unscored leads appear after
      if (a.lead_score == null && b.lead_score == null) return 0;
      if (a.lead_score == null) return 1;
      if (b.lead_score == null) return -1;
      return (b.lead_score ?? 0) - (a.lead_score ?? 0);
    })
    .slice(0, 4);

  const quickActions = [
    { href: "/leads", label: "Add Lead", icon: "M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" },
    { href: "/properties", label: "Add Property", icon: "M12 4.5v15m7.5-7.5h-15" },
    { href: "/calendar", label: "Schedule Appointment", icon: "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0V11.25A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" },
    { href: "/pipeline", label: "View Pipeline", icon: "M3.75 4.5h16.5v2.379a1.5 1.5 0 01-.44 1.06l-5.37 5.37a1.5 1.5 0 00-.44 1.061v4.245a1.5 1.5 0 01-.659 1.242l-2.25 1.53a1.5 1.5 0 01-2.341-1.242v-5.775a1.5 1.5 0 00-.44-1.06l-5.37-5.37a1.5 1.5 0 01-.44-1.061V4.5z" },
    { href: "/analytics", label: "View Analytics", icon: "M3 13.125c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" },
  ];

  const statCards = [
    { label: "Total Leads", value: String(totalLeads), trend: leadTrend, sparkline: leadSparkline, color: "#10B981", iconBg: "bg-emerald-50 dark:bg-emerald-900/20", icon: "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z", iconColor: "text-emerald-600" },
    { label: "Active Listings", value: String(totalProperties), trend: propTrend, sparkline: propSparkline, color: "#6366F1", iconBg: "bg-indigo-50 dark:bg-indigo-900/20", icon: "M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21", iconColor: "text-indigo-600" },
    { label: "Pipeline Value", value: `€${activePipelineValue.toLocaleString("en-IE")}`, trend: 15, sparkline: leadSparkline.map((v) => v * 250000), color: "#8B5CF6", iconBg: "bg-violet-50 dark:bg-violet-900/20", icon: "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z", iconColor: "text-violet-600" },
    { label: "Conversion Rate", value: `${conversionRate}%`, trend: closedLeads > 0 ? 8 : 0, sparkline: [0, 1, 0, 2, 1, 3, Number(conversionRate)], color: "#F59E0B", iconBg: "bg-amber-50 dark:bg-amber-900/20", icon: "M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941", iconColor: "text-amber-600" },
  ];

  const showSetup = allLeads.length === 0;

  return (
    <main className="flex-1 p-8 bg-white dark:bg-slate-950">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Welcome back, {firstName} 👋
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Here&apos;s what&apos;s happening with your business today.</p>
      </div>

      {showSetup && (
        <SetupAssistant initialLeadCount={allLeads.length} />
      )}

      {/* All dashboard content — hidden until setup is complete */}
      {!showSetup && (
      <>{/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5" style={{ boxShadow: "0 1px 3px rgba(15,23,42,.08)" }}>
            <div className="flex items-start justify-between mb-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{card.label}</p>
              <div className={`w-9 h-9 rounded-xl ${card.iconBg} flex items-center justify-center flex-shrink-0`}>
                <svg className={`w-[18px] h-[18px] ${card.iconColor}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={card.icon} />
                </svg>
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-3">{card.value}</p>
            <div className="flex items-center justify-between">
              <p className={`text-xs font-semibold flex items-center gap-1 ${card.trend >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                {card.trend >= 0 ? "↑" : "↓"} {Math.abs(card.trend)}%
                <span className="text-slate-400 dark:text-slate-500 font-normal">vs last 7 days</span>
              </p>
              <Sparkline data={card.sparkline} color={card.color} />
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-8">
        {quickActions.map((a) => (
          <Link key={a.href} href={a.href} className="flex items-center gap-3 bg-white dark:bg-gray-900 rounded-xl border border-slate-100 dark:border-slate-800 px-4 py-3 hover:border-emerald-200 dark:hover:border-emerald-800 hover:shadow-sm transition group" style={{ boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-100 transition">
              <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d={a.icon} />
              </svg>
            </div>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 truncate">{a.label}</span>
          </Link>
        ))}
      </div>

      {/* Main grid */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Today's Focus */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6" style={{ boxShadow: "0 1px 3px rgba(15,23,42,.08)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: "0 0 2px" }}>🎯 Today&apos;s Focus</h2>
              <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>Items that deserve your attention right now</p>
            </div>
          </div>
          <FocusPanel userName={displayName} />
        </div>

        {/* Upcoming Appointments */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6" style={{ boxShadow: "0 1px 3px rgba(15,23,42,.08)" }}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Upcoming Appointments</h2>
            <Link href="/calendar" className="text-sm font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1">Open calendar →</Link>
          </div>
          {upcomingAppointments.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">Nothing scheduled in the next 2 days</p>
          ) : (
            <div className="space-y-2">
              {upcomingAppointments.map((appt) => {
                const d = new Date(appt.scheduled_at);
                return (
                  <Link key={appt.id} href={appt.leads ? `/leads/${appt.leads.id}` : "/calendar"} className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex flex-col items-center justify-center flex-shrink-0">
                      <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-wide">{d.toLocaleDateString("en-IE", { month: "short" })}</span>
                      <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400 leading-tight">{d.getDate()}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{appt.title}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{appt.leads?.name || "Lead"} · {d.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" })}</p>
                      {appt.location && (
                        <p className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1 mt-0.5">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" /></svg>
                          {appt.location}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Leads */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6" style={{ boxShadow: "0 1px 3px rgba(15,23,42,.08)" }}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Recent Leads</h2>
            <Link href="/leads" className="text-sm font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1">View all →</Link>
          </div>
          {recentLeads.length === 0 ? <p className="text-sm text-slate-400 text-center py-8">No leads yet</p> : (
            <div className="space-y-1">
              {recentLeads.map((lead) => (
                <Link key={lead.id} href={`/leads/${lead.id}`} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${avatarColor(lead.name ?? "")}`}>{initials(lead.name ?? "")}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{lead.name}</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{lead.preferred_area || lead.property || "—"}</p>
                  </div>
                  <StatusBadge status={lead.status} />
                  <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap ml-1">{timeAgo(lead.created_at)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Properties */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6" style={{ boxShadow: "0 1px 3px rgba(15,23,42,.08)" }}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Recent Properties</h2>
            <Link href="/properties" className="text-sm font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1">View all →</Link>
          </div>
          {recentProperties.length === 0 ? <p className="text-sm text-slate-400 text-center py-8">No properties yet</p> : (
            <div className="space-y-1">
              {recentProperties.map((prop) => (
                <Link key={prop.id} href="/properties" className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                  <div className="w-12 h-10 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 flex-shrink-0">
                    {prop.image_urls?.[0] ? (
                      <img src={prop.image_urls[0]} alt={prop.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" /></svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{prop.name}</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{prop.location || "—"}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{prop.price ? `€${Number(prop.price).toLocaleString("nl-NL")}` : "POA"}</p>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${prop.status === "available" ? "bg-emerald-100 text-emerald-700" : prop.status === "sold" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                      {prop.status === "available" ? "For Sale" : prop.status === "sold" ? "Sold" : "Under Offer"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
      </>)}
    </main>
  );
}
