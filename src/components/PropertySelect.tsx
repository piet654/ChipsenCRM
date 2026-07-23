"use client";

import { useState } from "react";
import Link from "next/link";
import { useProperties } from "@/lib/useProperties";
import FloatingDropdown from "./FloatingDropdown";

export default function PropertySelect({
  current,
  onSave,
}: {
  current: string;
  onSave: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const properties = useProperties();

  return (
    <FloatingDropdown
      open={open}
      onOpenChange={setOpen}
      minWidth={240}
      trigger={({ onClick }) => (
        <button
          type="button"
          onClick={onClick}
          className="flex items-center gap-1.5 text-sm text-left w-full hover:bg-teal-50 rounded px-1 -mx-1 py-0.5 transition cursor-pointer whitespace-nowrap"
        >
          {current ? (
            <span>{current}</span>
          ) : (
            <span className="text-slate-300 dark:text-slate-600">Select property...</span>
          )}
        </button>
      )}
    >
      {properties.length === 0 ? (
        <div className="px-3 py-3 text-sm text-slate-400 dark:text-slate-500 whitespace-nowrap">
          No properties yet.{" "}
          <Link href="/properties" className="text-teal-600 hover:underline" onClick={(e) => e.stopPropagation()}>
            Add one
          </Link>
        </div>
      ) : (
        properties.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSave(p.name);
              setOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition text-left text-sm whitespace-nowrap ${
              current === p.name ? "bg-slate-50 dark:bg-slate-800/50 font-medium" : ""
            }`}
          >
            <span className="truncate">{p.name}</span>
            {current === p.name && (
              <svg className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
        ))
      )}
    </FloatingDropdown>
  );
}
