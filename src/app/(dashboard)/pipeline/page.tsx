import { getLeads } from "@/lib/data/leads";
import { getCurrentUserProfile } from "@/lib/data/profile";
import KanbanBoard from "@/components/KanbanBoard";

export default async function PipelinePage() {
  const [leads, { user, profile }] = await Promise.all([getLeads(), getCurrentUserProfile()]);

  const agentName = profile?.name ?? (user?.user_metadata?.name as string | undefined) ?? user?.email ?? "";

  return (
    <main className="flex-1 flex flex-col p-8 overflow-hidden bg-[#F8FAFC]">
      {/* Page header */}
      <div className="flex items-center justify-between mb-7 flex-shrink-0">
        <div>
          <h1 className="text-[40px] font-bold tracking-tight text-[#0F172A] leading-tight">Pipeline</h1>
          <p className="text-[15px] text-[#64748B] mt-1">Drag and drop leads between stages to update their status.</p>
        </div>

        {/* Header actions */}
        <div className="flex items-center gap-3">
          {/* Date range (decorative) */}
          <button className="flex items-center gap-2 h-10 px-4 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#475569] hover:bg-[#F8FAFC] transition whitespace-nowrap"
            style={{ boxShadow: "0 1px 2px rgba(15,23,42,.04)" }}>
            <svg className="w-4 h-4 text-[#94A3B8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0V11.25A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
            </svg>
            Jun 3, 2026 – Jul 2, 2026
            <svg className="w-3.5 h-3.5 text-[#CBD5E1]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>

          {/* Filters */}
          <button className="flex items-center gap-2 h-10 px-4 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#475569] hover:bg-[#F8FAFC] transition"
            style={{ boxShadow: "0 1px 2px rgba(15,23,42,.04)" }}>
            <svg className="w-4 h-4 text-[#94A3B8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
            </svg>
            Filters
            <svg className="w-3.5 h-3.5 text-[#CBD5E1]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>

          {/* New Lead */}
          <div className="flex">
            <button
              className="flex items-center gap-2 h-10 pl-4 pr-3 rounded-l-xl bg-[#10B981] hover:bg-[#059669] text-white text-sm font-semibold transition shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              New Lead
            </button>
            <button className="h-10 w-9 rounded-r-xl bg-[#0DA876] hover:bg-[#059669] text-white border-l border-[#0DA876] flex items-center justify-center transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Kanban board + stats */}
      <div className="flex-1 overflow-y-auto">
        <KanbanBoard leads={leads ?? []} agentName={agentName} />
      </div>
    </main>
  );
}
