"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PhoneInput from "./ui/PhoneInput";

function formatCurrency(raw: string) {
  const n = Number(raw);
  if (!raw || isNaN(n)) return null;
  return `€${new Intl.NumberFormat("nl-NL").format(n)}`;
}

export default function EditableField({
  leadId,
  field,
  value,
  format,
}: {
  leadId: string;
  field: string;
  value: string;
  format?: "currency";
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [currentValue, setCurrentValue] = useState(value);
  const [fieldError, setFieldError] = useState("");

  function validate(v: string) {
    if (field === "phone" && v.trim() && !v.trim().startsWith("+")) {
      setFieldError("Must start with a country code (e.g. +31)");
      return false;
    }
    setFieldError("");
    return true;
  }

  async function save() {
    if (!validate(currentValue)) return;
    await fetch("/api/update-lead-field", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, field, value: currentValue }),
    });

    setEditing(false);
    router.refresh();
  }

  if (editing) {
    if (field === "phone") {
      return (
        <div>
          <PhoneInput
            value={currentValue}
            onChange={(v) => { setCurrentValue(v); if (fieldError) setFieldError(""); }}
            autoFocus
            inputClassName={`flex-1 border rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:border-slate-600 outline-none focus:ring-2 focus:ring-teal-500 ${fieldError ? "border-red-400" : "border-slate-200 dark:border-slate-600"}`}
          />
          {fieldError && <p className="text-xs text-red-500 mt-1">{fieldError}</p>}
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={save} className="text-xs px-3 py-1.5 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 transition">Save</button>
            <button type="button" onClick={() => { setEditing(false); setFieldError(""); setCurrentValue(value); }} className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition">Cancel</button>
          </div>
        </div>
      );
    }

    return (
      <div>
        <input
          autoFocus
          value={currentValue}
          onChange={(e) => { setCurrentValue(e.target.value); if (fieldError) validate(e.target.value); }}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") { setEditing(false); setFieldError(""); }
          }}
          className={`border rounded-lg px-3 py-2 w-full bg-white dark:bg-gray-900 dark:border-slate-600 ${fieldError ? "border-red-400" : ""}`}
        />
        {fieldError && <p className="text-xs text-red-500 mt-1">{fieldError}</p>}
      </div>
    );
  }

  return (
    <div
      onClick={() => setEditing(true)}
      title="Click to edit"
      className="group flex items-center gap-2 cursor-pointer rounded-lg px-2 py-1.5 -mx-2 -my-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
    >
      <span className="font-medium text-slate-800 dark:text-slate-200">
        {format === "currency"
          ? (formatCurrency(currentValue) ?? <span className="text-slate-400 dark:text-slate-500 font-normal">—</span>)
          : (currentValue || <span className="text-slate-400 dark:text-slate-500 font-normal">—</span>)}
      </span>
      <svg
        className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-teal-500 dark:group-hover:text-teal-400 flex-shrink-0 transition opacity-0 group-hover:opacity-100"
        fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487z" />
      </svg>
    </div>
  );
}