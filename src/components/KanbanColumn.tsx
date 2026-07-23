"use client";

import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import KanbanCard from "./KanbanCard";

const COLUMN_STYLES: Record<string, { dot: string }> = {
  new:                  { dot: "bg-[#3B82F6]" },
  contacted:            { dot: "bg-[#F59E0B]" },
  "appointment booked": { dot: "bg-[#10B981]" },
  won:                  { dot: "bg-[#22C55E]" },
  lost:                 { dot: "bg-[#EF4444]" },
};

function EmptyState({ isOver }: { isOver: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 rounded-xl border-2 border-dashed transition-colors ${
      isOver ? "border-emerald-300 bg-emerald-50" : "border-[#E2E8F0] bg-[#F8FAFC]"
    }`}>
      <svg className={`w-8 h-8 mb-2 ${isOver ? "text-emerald-400" : "text-[#CBD5E1]"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.25}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 13.5h3.86a2.25 2.25 0 012.012 1.244l.256.512a2.25 2.25 0 002.013 1.244h3.218a2.25 2.25 0 002.013-1.244l.256-.512a2.25 2.25 0 012.013-1.244h3.859m-19.5.338V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 00-2.15-1.588H6.911a2.25 2.25 0 00-2.15 1.588L2.35 13.177a2.25 2.25 0 00-.1.661z" />
      </svg>
      <p className={`text-[13px] font-semibold ${isOver ? "text-emerald-600" : "text-[#94A3B8]"}`}>No leads yet</p>
      <p className={`text-[12px] mt-0.5 ${isOver ? "text-emerald-500" : "text-[#CBD5E1]"}`}>Drag leads here</p>
    </div>
  );
}

export default function KanbanColumn({
  id, label, leads, agentAvatars, onAddLead, isArchive = false, pageSize = 20,
}: {
  id: string;
  label: string;
  leads: any[];
  agentAvatars: Record<string, string>;
  onAddLead?: () => void;
  isArchive?: boolean;
  pageSize?: number;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const s = COLUMN_STYLES[id] ?? COLUMN_STYLES.new;
  const totalValue = leads.reduce((sum, l) => sum + (Number(l.budget) || 0), 0);
  const visibleLeads = leads.slice(0, visibleCount);
  const hiddenCount = leads.length - visibleCount;

  return (
    <div className="flex flex-col w-[300px] flex-shrink-0 bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden"
      style={{ boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>

      {/* Column header */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
            <span className="text-[14px] font-semibold text-[#0F172A]">{label}</span>
          </div>
          <span className="text-[12px] font-semibold text-[#94A3B8] bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded-full">
            {leads.length.toLocaleString()}
          </span>
        </div>
        {!isArchive && totalValue > 0 && (
          <p className="text-[13px] font-semibold text-[#64748B] pl-[18px]">
            €{totalValue.toLocaleString("en-IE")}
          </p>
        )}
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={`flex flex-col gap-2.5 px-3 pb-3 flex-1 min-h-[120px] transition-colors ${
          isOver ? "bg-emerald-50/40" : ""
        }`}
      >
        {isArchive ? (
          /* ── Archive mode: show count + link, still droppable ── */
          <div className={`flex flex-col items-center justify-center py-8 rounded-xl border-2 border-dashed transition-colors ${
            isOver ? "border-emerald-300 bg-emerald-50" : "border-[#F1F5F9] bg-[#FAFAFA]"
          }`}>
            <p className="text-[28px] font-bold text-[#0F172A] leading-none mb-1">
              {leads.length.toLocaleString()}
            </p>
            <p className="text-[12px] text-[#94A3B8] mb-3">
              {leads.length === 1 ? "lead" : "leads"} archived
            </p>
            <a
              href={`/leads?status=${encodeURIComponent(id)}`}
              className="text-[12px] font-semibold text-[#10B981] hover:underline"
            >
              View archive →
            </a>
            {isOver && (
              <p className="text-[11px] text-emerald-600 font-semibold mt-2">Drop to move here</p>
            )}
          </div>
        ) : (
          <>
            {visibleLeads.map((lead) => (
              <KanbanCard key={lead.id} lead={lead} avatarUrl={agentAvatars[lead.agent]} />
            ))}

            {leads.length === 0 && <EmptyState isOver={isOver} />}

            {/* Pagination */}
            {leads.length > pageSize && (
              <div className="pt-1 text-center">
                {hiddenCount > 0 ? (
                  <>
                    <p className="text-[11px] text-[#94A3B8] mb-1.5">
                      Showing {visibleCount} of {leads.length.toLocaleString()}
                    </p>
                    <button
                      onClick={() => setVisibleCount(c => c + pageSize)}
                      className="w-full py-2 rounded-lg text-[12px] font-semibold text-[#64748B] hover:text-[#0F172A] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] transition-all"
                    >
                      Load {Math.min(pageSize, hiddenCount)} more
                    </button>
                  </>
                ) : (
                  <p className="text-[11px] text-[#94A3B8]">All {leads.length} leads shown</p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Add lead button — only for working columns */}
      {onAddLead && !isArchive && (
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={onAddLead}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[13px] font-semibold text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A] border border-dashed border-[#E2E8F0] hover:border-[#CBD5E1] transition-all duration-150"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add lead
          </button>
        </div>
      )}
    </div>
  );
}
