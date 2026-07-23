"use client";

import { useState } from "react";

export default function NotesEditor({
  leadId,
  currentNotes,
}: {
  leadId: string;
  currentNotes: string;
}) {
  const [notes, setNotes] = useState(currentNotes || "");
  const [saved, setSaved] = useState(false);

  async function saveNotes() {
    await fetch("/api/update-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, notes }),
    });

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div>
      <textarea
        className="border p-3 w-full mt-2 rounded-lg bg-white dark:bg-gray-900 dark:border-slate-600"
        rows={6}
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value);
          setSaved(false);
        }}
      />

      <div className="flex items-center gap-3 mt-2">
        <button
          onClick={saveNotes}
          className="bg-emerald-500 text-white px-4 py-2 rounded"
        >
          Save Notes
        </button>

        {saved && (
          <span className="text-green-600 text-sm font-medium">
            Saved!
          </span>
        )}
      </div>
    </div>
  );
}