import { getLeads } from "@/lib/data/leads";
import { getUpcomingAppointments } from "@/lib/data/appointments";
import LeadsWorkspace from "@/components/LeadsWorkspace";

export default async function LeadsPage() {
  let leads, upcomingAppointments, error: Error | null = null;
  try {
    [leads, upcomingAppointments] = await Promise.all([getLeads(), getUpcomingAppointments()]);
  } catch (err) {
    error = err instanceof Error ? err : new Error("Unknown error");
  }

  // Build a map of lead_id → next appointment date for the export
  const nextAppointmentByLead: Record<string, string> = {};
  (upcomingAppointments ?? []).forEach((a) => {
    if (a.lead_id && !nextAppointmentByLead[a.lead_id]) {
      nextAppointmentByLead[a.lead_id] = a.scheduled_at;
    }
  });

  if (error) {
    return (
      <main className="flex-1 p-8 overflow-y-auto flex items-center justify-center bg-[#F8FAFC]">
        <div className="text-center max-w-sm">
          <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">Couldn&apos;t load leads</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{error.message}</p>
          <a href="/leads" className="text-sm font-semibold text-teal-600 hover:text-teal-700 transition">Try again</a>
        </div>
      </main>
    );
  }

  const allLeads = leads ?? [];
  const totalLeads = allLeads.length;
  const activeLeads = allLeads.filter(
    (lead) => lead.status !== "won" && lead.status !== "lost"
  ).length;
  const wonLeads = allLeads.filter((lead) => lead.status === "won").length;
  const conversionRate = totalLeads > 0 ? ((wonLeads / totalLeads) * 100).toFixed(1) : "0";
  const averageLeadScore =
    totalLeads > 0
      ? (allLeads.reduce((sum, lead) => sum + (lead.lead_score || 0), 0) / totalLeads).toFixed(1)
      : "0";

  return (
    <main className="flex-1 p-8 overflow-y-auto bg-[#F8FAFC]">
      {/* Page Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-[40px] font-bold text-[#0F172A] tracking-tight leading-none">Leads</h1>
          <p className="text-[15px] text-[#64748B] mt-1">Track and manage your sales pipeline</p>
        </div>
        <div className="flex items-center gap-0 mt-1">
          <button className="flex items-center gap-2 px-5 py-2.5 rounded-l-xl bg-[#10B981] hover:bg-[#059669] text-white text-sm font-semibold shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-px">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Lead
          </button>
          <button className="flex items-center justify-center w-9 h-[42px] rounded-r-xl bg-[#0DA876] hover:bg-[#059669] text-white shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-px border-l border-[#0DA876]">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-5 mt-8 mb-8">
        {/* Total Leads */}
        <div
          className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 relative overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
          style={{ boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-emerald-50 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
              </svg>
            </div>
            <div className="flex items-center gap-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Total Leads</p>
            </div>
          </div>
          <p className="text-[32px] font-bold text-[#0F172A] mt-5 leading-none">{totalLeads}</p>
          <p className="text-[12px] font-semibold text-emerald-600 mt-2 flex items-center gap-1">
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
            </svg>
            20% vs last 7 days
          </p>
          <svg
            className="absolute bottom-4 right-4"
            width="80"
            height="32"
            viewBox="0 0 80 32"
            fill="none"
          >
            <path
              d="M0 28 C10 24, 15 18, 25 16 C35 14, 38 20, 48 14 C55 10, 60 6, 70 4 C74 3, 77 3, 80 2"
              stroke="#10B981"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Active Leads */}
        <div
          className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 relative overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
          style={{ boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-emerald-50 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
              </svg>
            </div>
            <div className="flex items-center gap-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Active Leads</p>
            </div>
          </div>
          <p className="text-[32px] font-bold text-[#0F172A] mt-5 leading-none">{activeLeads}</p>
          <p className="text-[12px] font-semibold text-emerald-600 mt-2 flex items-center gap-1">
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
            </svg>
            12% vs last 7 days
          </p>
          <svg
            className="absolute bottom-4 right-4"
            width="80"
            height="32"
            viewBox="0 0 80 32"
            fill="none"
          >
            <path
              d="M0 26 C8 22, 18 20, 28 18 C38 16, 42 22, 52 16 C60 11, 65 8, 80 4"
              stroke="#10B981"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Conversion Rate */}
        <div
          className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 relative overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
          style={{ boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-violet-50 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
              </svg>
            </div>
            <div className="flex items-center gap-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Conversion Rate</p>
            </div>
          </div>
          <p className="text-[32px] font-bold text-[#0F172A] mt-5 leading-none">{conversionRate}%</p>
          <p className="text-[12px] font-semibold text-emerald-600 mt-2 flex items-center gap-1">
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
            </svg>
            5% vs last 7 days
          </p>
          <svg
            className="absolute bottom-4 right-4"
            width="80"
            height="32"
            viewBox="0 0 80 32"
            fill="none"
          >
            <path
              d="M0 30 C12 26, 20 24, 30 20 C40 16, 44 18, 54 12 C62 8, 70 6, 80 3"
              stroke="#8B5CF6"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Avg Lead Score */}
        <div
          className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 relative overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
          style={{ boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-amber-50 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
              </svg>
            </div>
            <div className="flex items-center gap-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Avg Lead Score</p>
            </div>
          </div>
          <p className="text-[32px] font-bold text-[#0F172A] mt-5 leading-none">
            {averageLeadScore}<span className="text-base font-medium text-[#94A3B8]">/10</span>
          </p>
          <p className="text-[12px] font-semibold text-emerald-600 mt-2 flex items-center gap-1">
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
            </svg>
            8% vs last 7 days
          </p>
          <svg
            className="absolute bottom-4 right-4"
            width="80"
            height="32"
            viewBox="0 0 80 32"
            fill="none"
          >
            <path
              d="M0 28 C6 24, 14 22, 22 20 C32 17, 36 24, 46 18 C54 13, 64 8, 80 5"
              stroke="#F59E0B"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      <LeadsWorkspace leads={allLeads} nextAppointmentByLead={nextAppointmentByLead} />
    </main>
  );
}
