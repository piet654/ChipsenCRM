"use client";

import { useState } from "react";

const REASONS = [
  "Bought another property",
  "Budget didn't work out",
  "No response",
  "Not interested",
  "Other",
];

export default function ReasonLostModal({
  onConfirm,
  onCancel,
}: {
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState(REASONS[0]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-modal-backdrop" onClick={onCancel} />
      <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 animate-modal-panel">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h3 className="text-[15px] font-bold text-[#0F172A] dark:text-slate-100">Why was this lead lost?</h3>
            <p className="text-[12px] text-[#64748B] dark:text-slate-400 mt-0.5">Helps improve future lead scoring</p>
          </div>
        </div>

        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full border border-[#E2E8F0] dark:border-slate-600 rounded-xl px-4 py-3 text-sm text-[#0F172A] dark:text-slate-200 bg-white dark:bg-slate-800 outline-none focus:ring-2 focus:ring-red-400 mb-5"
        >
          {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>

        <div className="flex gap-3">
          <button type="button" onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-600 text-[#475569] dark:text-slate-400 text-sm font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition">
            Skip
          </button>
          <button type="button" onClick={() => onConfirm(reason)}
            className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition">
            Mark as Lost
          </button>
        </div>
      </div>
    </div>
  );
}
