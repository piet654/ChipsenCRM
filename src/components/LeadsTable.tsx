"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { useAgentAvatars } from "@/lib/useAgentAvatars";
import LeadRow from "./LeadRow";
import ConfirmModal from "./ConfirmModal";
import NewLeadModal from "./NewLeadModal";
import { useToast } from "./ui/Toast";

type MoreFiltersState = {
  temperature: string;
  timeline: string;
  financing: string;
};

export default function LeadsTable({
  leads,
  search = "",
  statusFilter = "all",
  agentFilter = "all",
  sourceFilter = "all",
  moreFilters = { temperature: "all", timeline: "all", financing: "all" },
  rescoreRequested = false,
  onRescoreHandled,
}: {
  leads: any[];
  search?: string;
  statusFilter?: string;
  agentFilter?: string;
  sourceFilter?: string;
  moreFilters?: MoreFiltersState;
  rescoreRequested?: boolean;
  onRescoreHandled?: () => void;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const showToast = useToast();
  const [localLeads, setLocalLeads] = useState(leads);
  const [agentName, setAgentName] = useState("");
  const agentAvatars = useAgentAvatars();

  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [showNewLeadModal, setShowNewLeadModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRegenModal, setShowRegenModal] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [regenProgress, setRegenProgress] = useState({ done: 0, total: 0, succeeded: 0, failed: 0, skipped: 0 });
  const [regenSummary, setRegenSummary] = useState<{ succeeded: number; failed: number; skipped: number } | null>(null);

  // Open the rescore modal when LeadsWorkspace requests it via the filter bar button
  useEffect(() => {
    if (rescoreRequested) {
      setShowRegenModal(true);
      onRescoreHandled?.();
    }
  }, [rescoreRequested]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      supabase
        .from("profiles")
        .select("name")
        .eq("id", user.id)
        .single()
        .then(({ data: profile }) => {
          setAgentName(profile?.name ?? user.user_metadata?.name ?? user.email ?? "");
        });
    });
  }, []);

  useEffect(() => {
    setLocalLeads(leads);
  }, [leads]);

  async function createLead(data: Record<string, string>) {
    const tempLead = {
      id: `temp-${Date.now()}`,
      ...data,
      lead_score: null,
      temperature: null,
      created_at: new Date().toISOString(),
      _scoring: true,
    };
    setLocalLeads((prev) => [tempLead, ...prev]);

    const response = await fetch("/api/new-lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data }),
    });
    const json = await response.json();

    if (!json.error) {
      showToast("Lead created");
      router.refresh();
    } else {
      setLocalLeads((prev) => prev.filter((l) => l.id !== tempLead.id));
      showToast(`Failed to create lead: ${json.error}`, "error");
    }
  }

  const eligibleForRegen = localLeads.filter(
    (l: any) => l.status !== "won" && l.status !== "lost"
  );

  async function regenerateAll() {
    setShowRegenModal(false);
    if (eligibleForRegen.length === 0) return;
    setRegenerating(true);
    setRegenSummary(null);
    setRegenProgress({ done: 0, total: eligibleForRegen.length, succeeded: 0, failed: 0, skipped: 0 });

    let index = 0;

    async function worker() {
      while (index < eligibleForRegen.length) {
        const lead = eligibleForRegen[index++];
        let outcome: "succeeded" | "failed" | "skipped" = "failed";
        try {
          const res = await fetch("/api/generate-summary", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ leadId: lead.id }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.skipped) {
              outcome = "skipped";
            } else {
              outcome = "succeeded";
              // Merge every field the API returns so the table updates without needing a page refresh
              setLocalLeads((prev: any[]) =>
                prev.map((l: any) =>
                  l.id === lead.id
                    ? {
                        ...l,
                        lead_score:             data.lead_score            ?? l.lead_score,
                        temperature:            data.lead_temperature      ?? l.temperature,
                        confidence:             data.confidence            ?? l.confidence,
                        conversion_probability: data.conversion_probability ?? l.conversion_probability,
                        next_action:            data.next_action           ?? l.next_action,
                        follow_up_urgency:      data.follow_up_urgency     ?? l.follow_up_urgency,
                        ai_summary:             data.summary               ?? l.ai_summary,
                        missing_fields:         data.missing_fields        ?? l.missing_fields,
                      }
                    : l
                )
              );
            }
          }
        } catch {
          outcome = "failed";
        }
        setRegenProgress((prev) => ({
          ...prev,
          done: prev.done + 1,
          [outcome]: prev[outcome] + 1,
        }));
      }
    }

    await Promise.all(Array.from({ length: Math.min(3, eligibleForRegen.length) }, worker));
    setRegenerating(false);

    setRegenProgress(prev => {
      setRegenSummary({ succeeded: prev.succeeded, failed: prev.failed, skipped: prev.skipped });
      return prev;
    });

    // Sync server state in a transition — won't discard the optimistic updates already on screen
    startTransition(() => router.refresh());
  }

  async function confirmDelete() {
    setShowDeleteModal(false);
    try {
      await Promise.all(
        selectedLeads.map((id) =>
          fetch("/api/delete-lead", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ leadId: id }),
          })
        )
      );
      setLocalLeads((prev) => prev.filter((l) => !selectedLeads.includes(String(l.id))));
      showToast(selectedLeads.length > 1 ? "Leads deleted" : "Lead deleted");
      setSelectedLeads([]);
      router.refresh();
    } catch {
      showToast("Failed to delete lead(s)", "error");
    }
  }

  const displayedLeads = localLeads.filter((lead: any) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && lead.status !== "won" && lead.status !== "lost") ||
      lead.status === statusFilter;
    const matchesAgent = agentFilter === "all" || lead.agent === agentFilter;
    const matchesSource = sourceFilter === "all" || lead.lead_source === sourceFilter;
    const matchesTemperature = moreFilters.temperature === "all" || lead.temperature === moreFilters.temperature;
    const matchesTimeline = moreFilters.timeline === "all" || lead.timeline === moreFilters.timeline;
    const matchesFinancing = moreFilters.financing === "all" || lead.financing === moreFilters.financing;
    const matchesSearch =
      !search ||
      [lead.name, lead.email, lead.phone, lead.property, lead.agent, lead.motivation]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(search.toLowerCase()));
    return matchesStatus && matchesAgent && matchesSource && matchesTemperature && matchesTimeline && matchesFinancing && matchesSearch;
  });

  const allSelected =
    displayedLeads.length > 0 &&
    displayedLeads.every((l: any) => selectedLeads.includes(String(l.id)));

  return (
    <>
      <div
        className="bg-white rounded-[20px] border border-[#E2E8F0] mt-6 overflow-hidden"
        style={{ boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}
      >

        {/* Toolbar */}
        {selectedLeads.length > 0 ? (
          /* Bulk action bar */
          <div className="flex items-center justify-between px-5 py-3 bg-[#F0FDF4] border-b border-emerald-100">
            <p className="text-sm font-semibold text-emerald-700">
              {selectedLeads.length} selected
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowDeleteModal(true)}
                className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition"
              >
                Delete
              </button>
              {selectedLeads.length === 1 && (
                <button
                  onClick={() => router.push(`/leads/${selectedLeads[0]}`)}
                  className="px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold transition"
                >
                  View Profile
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Normal toolbar */
          <div className="flex items-center justify-between px-5 py-3 bg-white border-b border-[#F1F5F9]">
            {/* AI re-scoring notice */}
            <div className="flex items-center gap-2 py-3 text-[15px] font-medium text-emerald-600">
              <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423L16.5 15.75l.394 1.183a2.25 2.25 0 001.423 1.423L19.5 18.75l-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
              </svg>
              {regenerating
                ? `Analyzing ${regenProgress.done} / ${regenProgress.total}  ·  ${regenProgress.succeeded} updated  ·  ${regenProgress.failed} failed  ·  ${regenProgress.skipped} unchanged`
                : regenSummary
                  ? `Done — ${regenSummary.succeeded} updated${regenSummary.skipped ? `, ${regenSummary.skipped} unchanged` : ""}${regenSummary.failed ? `, ${regenSummary.failed} failed` : ""}`
                  : `${eligibleForRegen.length} leads eligible for analysis`}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowRegenModal(true)}
                disabled={regenerating || eligibleForRegen.length === 0}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-[#475569] text-sm font-semibold hover:bg-[#F8FAFC] transition-all duration-200 disabled:opacity-40"
              >
                {regenerating ? "Rescoring…" : "Rescore All"}
              </button>
              <button
                onClick={() => setShowNewLeadModal(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-sm font-semibold transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-px"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                New Lead
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] table-fixed">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] sticky top-0 z-10">
              <tr>
                {/* Checkbox */}
                <th className="w-12 pl-5 pr-3 py-4">
                  <input
                    type="checkbox"
                    aria-label="Select all leads"
                    checked={allSelected}
                    onChange={(e) =>
                      setSelectedLeads(
                        e.target.checked ? displayedLeads.map((l: any) => String(l.id)) : []
                      )
                    }
                    className="w-4 h-4 rounded accent-[#10B981] cursor-pointer"
                  />
                </th>
                <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-[.08em] text-[#64748B] w-[260px]">Lead</th>
                <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-[.08em] text-[#64748B] w-[120px]">Score</th>
                <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-[.08em] text-[#64748B] w-[140px]">Status</th>
                <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-[.08em] text-[#64748B] w-[130px]">Budget</th>
                <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-[.08em] text-[#64748B] w-[120px]">Timeline</th>
                <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-[.08em] text-[#64748B] w-[140px]">Agent</th>
                <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-[.08em] text-[#64748B] w-[100px]">
                  <span className="flex items-center gap-1">
                    Added
                    <svg className="w-3 h-3 text-[#CBD5E1]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15L12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9" />
                    </svg>
                  </span>
                </th>
                <th className="w-12 px-4 py-4" />
              </tr>
            </thead>

            <tbody>
              {displayedLeads.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center">
                    <svg
                      className="w-12 h-12 text-[#CBD5E1] mx-auto mb-3"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.25}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                    </svg>
                    <p className="text-sm font-semibold text-[#475569]">No leads found</p>
                    <p className="text-xs text-[#94A3B8] mt-1">Try adjusting your search or filters, or add a new lead</p>
                  </td>
                </tr>
              )}

              {displayedLeads.map((lead: any) => (
                <LeadRow
                  key={lead.id}
                  lead={lead}
                  selected={selectedLeads.includes(String(lead.id))}
                  avatarUrl={agentAvatars[lead.agent]}
                  onToggle={() =>
                    setSelectedLeads((prev) =>
                      prev.includes(String(lead.id))
                        ? prev.filter((id) => id !== String(lead.id))
                        : [...prev, String(lead.id)]
                    )
                  }
                />
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-[#F1F5F9] bg-white">
          <p className="text-[13px] text-[#64748B]">Showing 1 to {displayedLeads.length} of {displayedLeads.length} leads</p>
          <div className="flex items-center gap-1">
            <button className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:bg-[#F8FAFC] transition text-sm">&#8249;</button>
            <button className="w-8 h-8 rounded-lg bg-[#10B981] text-white flex items-center justify-center text-sm font-semibold">1</button>
            <button className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:bg-[#F8FAFC] transition text-sm">&#8250;</button>
          </div>
        </div>
      </div>

      {showNewLeadModal && (
        <NewLeadModal
          agentName={agentName}
          onClose={() => setShowNewLeadModal(false)}
          onSave={createLead}
        />
      )}

      {showDeleteModal && (
        <ConfirmModal
          title={`Delete ${selectedLeads.length} lead${selectedLeads.length > 1 ? "s" : ""}?`}
          message="This action cannot be undone."
          confirmLabel={`Delete ${selectedLeads.length > 1 ? `${selectedLeads.length} leads` : "lead"}`}
          onConfirm={confirmDelete}
          onCancel={() => setShowDeleteModal(false)}
        />
      )}

      {showRegenModal && (
        <ConfirmModal
          title={`Rescore ${eligibleForRegen.length} lead${eligibleForRegen.length > 1 ? "s" : ""}?`}
          message="This re-runs AI scoring on every active lead. Won and Lost leads are skipped. Keep this tab open until it finishes."
          confirmLabel="Rescore All"
          onConfirm={regenerateAll}
          onCancel={() => setShowRegenModal(false)}
        />
      )}
    </>
  );
}
