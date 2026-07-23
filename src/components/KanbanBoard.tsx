"use client";

import { useState } from "react";
import {
  DndContext, DragEndEvent, DragOverlay, DragStartEvent,
  PointerSensor, rectIntersection, useSensor, useSensors,
} from "@dnd-kit/core";
import KanbanColumn from "./KanbanColumn";
import KanbanCard from "./KanbanCard";
import NewLeadModal from "./NewLeadModal";
import { useAgentAvatars } from "@/lib/useAgentAvatars";
import { useToast } from "./ui/Toast";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

const COLUMNS = [
  { id: "new",                label: "New"         },
  { id: "contacted",          label: "Contacted"   },
  { id: "appointment booked", label: "Appointment" },
  { id: "won",                label: "Won"         },
  { id: "lost",               label: "Lost"        },
];

const STAGE_PROBABILITY: Record<string, number> = {
  new: 0.10, contacted: 0.25, "appointment booked": 0.60, won: 1.0, lost: 0,
};

const PAGE_SIZE = 20;

function sortByActivity(arr: any[]): any[] {
  return [...arr].sort((a, b) => {
    const aDate = a.last_contact_date ?? a.updated_at ?? a.created_at;
    const bDate = b.last_contact_date ?? b.updated_at ?? b.created_at;
    return new Date(bDate).getTime() - new Date(aDate).getTime();
  });
}

// Working stages — Won/Lost are always archive columns
const WORKING_STATUSES = new Set(["new", "contacted", "appointment booked"]);

// Current Work: relationships with evidence of recent HUMAN activity only.
// AI scoring and system events do not count — the relationship is the source of truth.
function isCurrentWork(lead: any): boolean {
  if (!WORKING_STATUSES.has(lead.status)) return false;
  // Appointment booked = something is literally in motion
  if (lead.status === "appointment booked") return true;
  // Human contact within the last 30 days
  if (lead.last_contact_date) {
    const days = (Date.now() - new Date(lead.last_contact_date).getTime()) / 86400000;
    if (days <= 30) return true;
  }
  // Brand-new lead (within 7 days) — hasn't had time to go cold yet
  if (lead.created_at) {
    const days = (Date.now() - new Date(lead.created_at).getTime()) / 86400000;
    if (days <= 7) return true;
  }
  return false;
}

export default function KanbanBoard({ leads: initial, agentName }: { leads: any[]; agentName: string }) {
  const router = useRouter();
  const showToast = useToast();
  const [leads, setLeads] = useState(initial);
  const [activeLead, setActiveLead] = useState<any | null>(null);
  const [showNewLead, setShowNewLead] = useState(false);
  const [viewMode, setViewMode] = useState<"current" | "active" | "all">("current");
  const agentAvatars = useAgentAvatars();

  const currentWorkCount = leads.filter(isCurrentWork).length;
  const activeCount = leads.filter(l => WORKING_STATUSES.has(l.status)).length;

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  function handleDragStart(event: DragStartEvent) {
    setActiveLead(leads.find((l) => String(l.id) === String(event.active.id)) ?? null);
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveLead(null);
    if (!over) return;
    const leadId = String(active.id);
    const newStatus = String(over.id);
    const lead = leads.find((l) => String(l.id) === leadId);
    if (!lead || lead.status === newStatus) return;
    setLeads((prev) => prev.map((l) => (String(l.id) === leadId ? { ...l, status: newStatus } : l)));
    await fetch("/api/update-lead-field", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, field: "status", value: newStatus }),
    });
  }

  async function createLead(data: Record<string, string>) {
    const tempLead = {
      id: `temp-${Date.now()}`, ...data, lead_score: null, temperature: null,
      created_at: new Date().toISOString(), _scoring: true,
    };
    setLeads((prev) => [tempLead, ...prev]);
    const res = await fetch("/api/new-lead", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data }),
    });
    const json = await res.json();
    if (!json.error) { showToast("Lead created"); router.refresh(); }
    else { setLeads((prev) => prev.filter((l) => l.id !== tempLead.id)); showToast(`Failed: ${json.error}`, "error"); }
  }

  // Stats
  const activeLeads = leads.filter(l => l.status !== "won" && l.status !== "lost");
  const totalPipelineValue = leads.reduce((s, l) => s + (Number(l.budget) || 0), 0);
  const weightedPipeline = leads.reduce((s, l) => s + (Number(l.budget) || 0) * (STAGE_PROBABILITY[l.status] ?? 0), 0);
  const leadsInPipeline = activeLeads.length;
  const wonLeads = leads.filter(l => l.status === "won").length;
  const lostLeads = leads.filter(l => l.status === "lost").length;
  const conversionRate = wonLeads + lostLeads > 0 ? ((wonLeads / (wonLeads + lostLeads)) * 100).toFixed(1) : "0";
  const avgScore = leads.length && leads.some(l => l.lead_score != null)
    ? (leads.reduce((s, l) => s + (l.lead_score || 0), 0) / leads.filter(l => l.lead_score != null).length).toFixed(1)
    : "—";

  const stats = [
    { label: "Total Pipeline Value", value: `€${totalPipelineValue.toLocaleString("en-IE")}`, sub: "Across all stages", icon: "M3 13.125c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z", color: "text-blue-500", bg: "bg-blue-50" },
    { label: "Weighted Pipeline", value: `€${weightedPipeline.toLocaleString("en-IE")}`, sub: "Based on stage probability", icon: "M15 10.5a3 3 0 11-6 0 3 3 0 016 0z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z", color: "text-violet-500", bg: "bg-violet-50" },
    { label: "Leads in Pipeline", value: String(leadsInPipeline), sub: "Active leads only", trend: "↑ 10% vs last 30 days", icon: "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z", color: "text-teal-500", bg: "bg-teal-50" },
    { label: "Conversion Rate", value: `${conversionRate}%`, sub: "Won / (Won + Lost)", trend: "↑ 10% vs last 30 days", icon: "M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941", color: "text-emerald-500", bg: "bg-emerald-50" },
    { label: "Average Lead Score", value: avgScore === "—" ? "—" : `${avgScore}/10`, sub: "Lead quality indicator", icon: "M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z", color: "text-amber-500", bg: "bg-amber-50" },
  ];

  return (
    <>
      {/* View toggle */}
      <div className="mb-5">
        <div className="flex items-center gap-2 mb-1.5">
          {(["current", "active", "all"] as const).map(mode => {
            const labels = {
              current: `Current work · ${currentWorkCount}`,
              active:  `All active · ${activeCount}`,
              all:     `Everyone · ${leads.length}`,
            };
            return (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`h-8 px-4 rounded-lg text-[13px] font-semibold transition-all ${
                  viewMode === mode
                    ? "bg-[#0F172A] text-white"
                    : "bg-white border border-[#E2E8F0] text-[#64748B] hover:border-[#CBD5E1]"
                }`}
              >
                {labels[mode]}
              </button>
            );
          })}
        </div>
        <p className="text-[12px] text-[#94A3B8]">
          {viewMode === "current" && "Relationships you're actively working on."}
          {viewMode === "active"  && "All relationships that are still in progress."}
          {viewMode === "all"     && "Every lead in your database."}
        </p>
      </div>

      <DndContext sensors={sensors} collisionDetection={rectIntersection} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        {/* Kanban columns */}
        <div className="flex gap-4 overflow-x-auto pb-4 items-start">
          {COLUMNS.map((col) => {
            const allColLeads = leads.filter((l) => l.status === col.id);
            const filteredColLeads = viewMode === "current"
              ? allColLeads.filter(isCurrentWork)
              : viewMode === "active"
              ? allColLeads
              : allColLeads;
            const colLeads = sortByActivity(filteredColLeads);
            const isArchive = (col.id === "won" || col.id === "lost") && viewMode !== "all";
            return (
              <KanbanColumn
                key={col.id}
                id={col.id}
                label={col.label}
                leads={colLeads}
                agentAvatars={agentAvatars}
                onAddLead={WORKING_STATUSES.has(col.id) ? () => setShowNewLead(true) : undefined}
                isArchive={isArchive}
                pageSize={PAGE_SIZE}
              />
            );
          })}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeLead ? <KanbanCard lead={activeLead} avatarUrl={agentAvatars[activeLead.agent]} isOverlay /> : null}
        </DragOverlay>
      </DndContext>

      {/* Bottom stats bar */}
      <div className="mt-6 bg-white rounded-2xl border border-[#E2E8F0] px-6 py-5 grid grid-cols-5 gap-6"
        style={{ boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
        {stats.map((stat) => (
          <div key={stat.label} className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${stat.bg} flex items-center justify-center flex-shrink-0`}>
              <svg className={`w-4 h-4 ${stat.color}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d={stat.icon} />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8] truncate">{stat.label}</p>
              <p className="text-[18px] font-bold text-[#0F172A] leading-tight">{stat.value}</p>
              {stat.trend ? (
                <p className="text-[11px] text-emerald-600 font-semibold">{stat.trend}</p>
              ) : (
                <p className="text-[11px] text-[#94A3B8]">{stat.sub}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {showNewLead && (
        <NewLeadModal agentName={agentName} onClose={() => setShowNewLead(false)} onSave={createLead} />
      )}
    </>
  );
}
