"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function GenerateFollowupButton({
  leadId,
  label,
}: {
  leadId: string;
  label?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "running" | "done">("idle");

  async function run() {
    setState("running");
    await fetch("/api/generate-followup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId }),
    });
    setState("done");
    router.refresh();
    setTimeout(() => setState("idle"), 3000);
  }

  return (
    <button
      onClick={run}
      disabled={state === "running"}
      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition disabled:opacity-50"
    >
      {state === "running" ? (
        <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/></svg> Drafting…</>
      ) : state === "done" ? (
        <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg> Follow-up draft ready</>
      ) : (
        label ?? "Refresh Follow-ups"
      )}
    </button>
  );
}