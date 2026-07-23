"use client";

import { useState } from "react";
import PropertySelect from "./PropertySelect";
import PhoneInput from "./ui/PhoneInput";

const TIMELINE_OPTIONS = ["", "Immediately", "1-3 months", "3-6 months", "6+ months"];
const FINANCING_OPTIONS = ["", "Cash Buyer", "Pre-approved", "Pre-qualified", "Working with Lender", "Needs Financing", "Financing Fell Through"];

export default function NewLeadModal({
  agentName,
  onClose,
  onSave,
}: {
  agentName: string;
  onClose: () => void;
  onSave: (data: Record<string, string>) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("new");
  const [budget, setBudget] = useState("");
  const [timeline, setTimeline] = useState("");
  const [financing, setFinancing] = useState("");
  const [motivation, setMotivation] = useState("");
  const [property, setProperty] = useState("");
  const [saving, setSaving] = useState(false);

  function validatePhone(v: string) {
    if (v.trim() && !v.trim().startsWith("+")) {
      setPhoneError("Phone must start with a country code (e.g. +31)");
      return false;
    }
    setPhoneError("");
    return true;
  }

  async function handleSave() {
    if (!name.trim()) return;
    if (!validatePhone(phone)) return;
    setSaving(true);
    await onSave({ name, phone, email, status, budget, timeline, financing, motivation, property, agentName });
    setSaving(false);
    onClose();
  }

  const inputClass = "w-full border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-500 bg-white dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 placeholder-slate-400";
  const labelClass = "block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white dark:bg-gray-900 shadow-2xl flex flex-col animate-slide-in-right">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-700">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">New Lead</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Add a new lead — AI will score it automatically</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">

          <div>
            <label className={labelClass}>Full Name <span className="text-red-500">*</span></label>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Jan de Vries" className={inputClass}
              onKeyDown={(e) => { if (e.key === "Enter") handleSave(); }}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Phone</label>
              <PhoneInput
                value={phone}
                onChange={(v) => { setPhone(v); if (phoneError) setPhoneError(""); }}
                inputClassName={`flex-1 border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-500 bg-white dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 placeholder-slate-400 ${phoneError ? "border-red-400 focus:ring-red-400" : ""}`}
              />
              {phoneError && <p className="text-xs text-red-500 mt-1">{phoneError}</p>}
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="jan@example.com" className={inputClass} />
            </div>
          </div>

          <div>
            <label className={labelClass}>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="appointment booked">Appointment Booked</option>
              <option value="won">Won</option>
              <option value="lost">Lost</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Budget</label>
              <div className="flex items-center border border-slate-200 dark:border-slate-600 rounded-xl focus-within:ring-2 focus-within:ring-teal-500 bg-white dark:bg-slate-800/50">
                <span className="pl-4 text-slate-400 dark:text-slate-500 text-sm">€</span>
                <input value={budget}
                  onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))}
                  inputMode="numeric" placeholder="350000"
                  className="flex-1 px-2 py-2.5 text-sm outline-none bg-transparent text-slate-900 dark:text-slate-100 placeholder-slate-400" />
              </div>
            </div>
            <div>
              <label className={labelClass}>Timeline</label>
              <select value={timeline} onChange={(e) => setTimeline(e.target.value)} className={inputClass}>
                {TIMELINE_OPTIONS.map((o) => <option key={o} value={o}>{o || "Select…"}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Financing</label>
            <select value={financing} onChange={(e) => setFinancing(e.target.value)} className={inputClass}>
              {FINANCING_OPTIONS.map((o) => <option key={o} value={o}>{o || "Select…"}</option>)}
            </select>
          </div>

          <div>
            <label className={labelClass}>Property Interest</label>
            <PropertySelect current={property} onSave={setProperty} />
          </div>

          <div>
            <label className={labelClass}>Motivation / Notes</label>
            <textarea value={motivation} onChange={(e) => setMotivation(e.target.value)}
              rows={3} placeholder="What's driving this lead to buy or sell?"
              className={`${inputClass} resize-none`} />
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/30 rounded-xl px-4 py-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Agent:</span> {agentName || "You"}
              {" · "}AI scoring runs automatically after saving.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-700 flex gap-3">
          <button type="button" onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition">
            Cancel
          </button>
          <button type="button" onClick={handleSave} disabled={saving || !name.trim()}
            className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold transition disabled:opacity-50">
            {saving ? "Saving…" : "Save Lead"}
          </button>
        </div>
      </div>
    </>
  );
}

