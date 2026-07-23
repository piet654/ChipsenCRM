"use client";

import { useState, useRef, useEffect } from "react";
import LeadFilters from "./LeadFilters";
import LeadsTable from "./LeadsTable";
import CSVImportModal from "./CSVImportModal";

// ─── Generic dropdown ─────────────────────────────────────────────────────────
function FilterDropdown({
  icon,
  label,
  value,
  options,
  onChange,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  active: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  const displayLabel = value === "all" ? label : value;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 h-[44px] px-4 rounded-[14px] text-sm font-medium transition whitespace-nowrap ${
          active
            ? "bg-emerald-50 border border-emerald-300 text-emerald-700"
            : "bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]"
        }`}
      >
        <span className={active ? "text-emerald-500" : "text-[#94A3B8]"}>{icon}</span>
        {displayLabel}
        <svg
          className={`w-3.5 h-3.5 ml-0.5 transition-transform duration-200 ${open ? "rotate-180" : ""} ${active ? "text-emerald-400" : "text-[#CBD5E1]"}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1.5 min-w-[180px] bg-white border border-[#E2E8F0] rounded-xl shadow-lg z-50 overflow-hidden py-1"
          style={{ boxShadow: "0 4px 16px rgba(15,23,42,.10)" }}>
          <button
            type="button"
            onClick={() => { onChange("all"); setOpen(false); }}
            className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-left transition ${
              value === "all" ? "bg-emerald-50 text-emerald-700 font-semibold" : "text-[#475569] hover:bg-[#F8FAFC]"
            }`}
          >
            {label}
            {value === "all" && (
              <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
          {options.length > 0 && <div className="h-px bg-[#F1F5F9] my-1" />}
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => { onChange(opt); setOpen(false); }}
              className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-left transition ${
                value === opt ? "bg-emerald-50 text-emerald-700 font-semibold" : "text-[#475569] hover:bg-[#F8FAFC]"
              }`}
            >
              {opt}
              {value === opt && (
                <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          ))}
          {options.length === 0 && (
            <p className="px-4 py-3 text-sm text-[#94A3B8] text-center">No options available</p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── More Filters panel ────────────────────────────────────────────────────────
type MoreFiltersState = {
  temperature: string;
  timeline: string;
  financing: string;
};

function MoreFiltersDropdown({
  filters,
  onChange,
}: {
  filters: MoreFiltersState;
  onChange: (f: MoreFiltersState) => void;
}) {
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState<MoreFiltersState>(filters);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setLocal(filters); }, [filters]);

  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  const activeCount = Object.values(filters).filter((v) => v !== "all" && v !== "").length;

  function apply() { onChange(local); setOpen(false); }
  function clear() { const empty = { temperature: "all", timeline: "all", financing: "all" }; setLocal(empty); onChange(empty); setOpen(false); }

  const selectClass = "w-full border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm text-[#0F172A] outline-none focus:ring-2 focus:ring-emerald-500 bg-white";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 h-[44px] px-4 rounded-[14px] text-sm font-medium transition whitespace-nowrap ${
          activeCount > 0
            ? "bg-emerald-50 border border-emerald-300 text-emerald-700"
            : "bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]"
        }`}
      >
        <svg className={`w-4 h-4 ${activeCount > 0 ? "text-emerald-500" : "text-[#94A3B8]"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
        </svg>
        More Filters
        {activeCount > 0 && (
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-white text-[10px] font-bold">{activeCount}</span>
        )}
        <svg className={`w-3.5 h-3.5 ml-0.5 transition-transform duration-200 ${open ? "rotate-180" : ""} ${activeCount > 0 ? "text-emerald-400" : "text-[#CBD5E1]"}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full right-0 mt-1.5 w-72 bg-white border border-[#E2E8F0] rounded-xl shadow-xl z-50 overflow-hidden"
          style={{ boxShadow: "0 4px 24px rgba(15,23,42,.12)" }}>
          <div className="px-5 py-4 border-b border-[#F1F5F9]">
            <p className="text-sm font-semibold text-[#0F172A]">More Filters</p>
          </div>

          <div className="px-5 py-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#64748B] mb-2">Temperature</label>
              <div className="flex gap-2">
                {["all", "Hot", "Warm", "Cold"].map((t) => (
                  <button key={t} type="button"
                    onClick={() => setLocal((p) => ({ ...p, temperature: t }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      local.temperature === t
                        ? "bg-emerald-500 text-white border-emerald-500"
                        : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {t === "all" ? "All" : t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#64748B] mb-2">Timeline</label>
              <select value={local.timeline} onChange={(e) => setLocal((p) => ({ ...p, timeline: e.target.value }))} className={selectClass}>
                <option value="all">All timelines</option>
                <option value="Immediately">Immediately</option>
                <option value="1-3 months">1-3 months</option>
                <option value="3-6 months">3-6 months</option>
                <option value="6+ months">6+ months</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#64748B] mb-2">Financing</label>
              <select value={local.financing} onChange={(e) => setLocal((p) => ({ ...p, financing: e.target.value }))} className={selectClass}>
                <option value="all">All financing</option>
                <option value="Cash Buyer">Cash Buyer</option>
                <option value="Pre-approved">Pre-approved</option>
                <option value="Pre-qualified">Pre-qualified</option>
                <option value="Working with Lender">Working with Lender</option>
                <option value="Needs Financing">Needs Financing</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2 px-5 py-4 border-t border-[#F1F5F9]">
            <button type="button" onClick={clear}
              className="flex-1 py-2 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC] transition">
              Clear all
            </button>
            <button type="button" onClick={apply}
              className="flex-1 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-sm font-semibold transition">
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── CSV export ───────────────────────────────────────────────────────────────
function exportLeadsCSV(leads: any[], nextAppointmentByLead: Record<string, string>) {
  const escape = (v: any) => `"${(v ?? "").toString().replace(/"/g, '""')}"`;

  function splitName(full: string) {
    const parts = (full ?? "").trim().split(/\s+/);
    const first = parts[0] ?? "";
    const last = parts.slice(1).join(" ");
    return { first, last };
  }

  function fmtDate(iso: string | null | undefined) {
    if (!iso) return "";
    try { return new Date(iso).toISOString().slice(0, 10); } catch { return iso; }
  }

  const headers = [
    "First Name", "Last Name", "Email", "Phone",
    "Status", "AI Score",
    "Budget", "Preferred City", "Property Type",
    "Assigned Agent",
    "Date Added", "Last Contact", "Next Appointment",
    "AI Summary", "Notes",
    // extra fields
    "Timeline", "Financing", "Motivation", "Lead Source", "Temperature",
  ];

  const rows = leads.map((l) => {
    const { first, last } = splitName(l.name);
    const nextAppt = nextAppointmentByLead[l.id] ?? "";
    return [
      first, last, l.email, l.phone,
      l.status, l.lead_score,
      l.budget, l.preferred_area, l.property_type,
      l.agent,
      fmtDate(l.created_at), fmtDate(l.last_contact_date), fmtDate(nextAppt),
      l.ai_summary, l.notes,
      l.timeline, l.financing, l.motivation, l.lead_source, l.temperature,
    ].map(escape).join(",");
  });

  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" }); // BOM for Excel
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `chipsen-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Main workspace ────────────────────────────────────────────────────────────
export default function LeadsWorkspace({
  leads,
  nextAppointmentByLead = {},
}: {
  leads: any[];
  nextAppointmentByLead?: Record<string, string>;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [agentFilter, setAgentFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [moreFilters, setMoreFilters] = useState<MoreFiltersState>({
    temperature: "all",
    timeline: "all",
    financing: "all",
  });
  // Bridge: when true, LeadsTable will open its rescore confirmation modal
  const [rescoreRequested, setRescoreRequested] = useState(false);
  const [showImport, setShowImport] = useState(false);

  // Derive unique agents and sources from actual lead data
  const uniqueAgents = [...new Set(leads.map((l) => l.agent).filter(Boolean))].sort();
  const uniqueSources = [...new Set(leads.map((l) => l.lead_source).filter(Boolean))].sort();

  const counts = {
    all: leads.length,
    new: leads.filter((l) => l.status === "new").length,
    contacted: leads.filter((l) => l.status === "contacted").length,
    "appointment booked": leads.filter((l) => l.status === "appointment booked").length,
    won: leads.filter((l) => l.status === "won").length,
    lost: leads.filter((l) => l.status === "lost").length,
  };

  return (
    <>
      {showImport && <CSVImportModal onClose={() => setShowImport(false)} />}

      {/* Search + Filter Toolbar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads by name, email, phone or property..."
            className="h-[52px] w-full border border-[#E2E8F0] rounded-[14px] bg-white pl-11 pr-4 text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981] transition"
          />
          {search && (
            <button onClick={() => setSearch("")} aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#CBD5E1] hover:text-[#94A3B8] transition">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <FilterDropdown
          icon={
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
            </svg>
          }
          label="All Agents"
          value={agentFilter}
          options={uniqueAgents}
          onChange={setAgentFilter}
          active={agentFilter !== "all"}
        />

        <FilterDropdown
          icon={
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
            </svg>
          }
          label="All Sources"
          value={sourceFilter}
          options={uniqueSources}
          onChange={setSourceFilter}
          active={sourceFilter !== "all"}
        />

        <MoreFiltersDropdown filters={moreFilters} onChange={setMoreFilters} />
      </div>

      {/* Filter Chips + Action Buttons Row */}
      <LeadFilters
        active={statusFilter}
        onChange={setStatusFilter}
        counts={counts}
        onRescore={() => setRescoreRequested(true)}
        onExport={() => exportLeadsCSV(leads, nextAppointmentByLead)}
        onImport={() => setShowImport(true)}
      />

      <LeadsTable
        leads={leads}
        search={search}
        statusFilter={statusFilter}
        agentFilter={agentFilter}
        sourceFilter={sourceFilter}
        moreFilters={moreFilters}
        rescoreRequested={rescoreRequested}
        onRescoreHandled={() => setRescoreRequested(false)}
      />
    </>
  );
}
