"use client";

import { useState } from "react";

export default function EditableStatus({
  leadId,
  status,
}: {
  leadId: string;
  status: string;
}) {
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [currentStatus, setCurrentStatus] = useState(status);

    async function updateStatus(
    newStatus: string
    ) {
    setSaving(true);

    setCurrentStatus(newStatus);

    await fetch("/api/update-status", {
        method: "POST",
        headers: {
        "Content-Type": "application/json",
        },
        body: JSON.stringify({
        leadId,
        status: newStatus,
        }),
    });

    setSaving(false);
    setEditing(false);
    }


    if (saving) {
        return (
        <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-sm font-medium">
            Updating...
        </span>
        );
      }
      
    if (editing) {
        return (
          <select
            autoFocus
            value={currentStatus}
            onChange={(e) => {
              updateStatus(e.target.value);
            }}
            onBlur={() => setEditing(false)}
            className="w-[190px]
                        rounded-xl
                        border
                        border-slate-200
                        dark:border-slate-600
                        bg-white
                        dark:bg-gray-900
                        px-4
                        py-2
                        text-sm
                        font-medium
                        shadow-sm"
          >
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="appointment booked">
              Appointment Booked
            </option>
            <option value="won">Won</option>
            <option value="lost">Lost</option>
            
          </select>
          
        );
      }

  return (
    <div
      onClick={() => setEditing(true)}
      className="  cursor-pointer inline-block transition"
    >
      {currentStatus === "won" ? (
        <span className="px-3 py-1 rounded-full bg-green-100 text-green-800 text-sm font-medium">
          Won
        </span>
      ) : currentStatus === "contacted" ? (
        <span className="px-3 py-1 rounded-full bg-yellow-100 text-yellow-800 text-sm font-medium">
          Contacted
        </span>
      ) : currentStatus === "appointment booked" ? (
        <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-sm font-medium">
          Appointment Booked
        </span>
      ) : currentStatus === "lost" ? (
        <span className="px-3 py-1 rounded-full bg-red-100 text-red-800 text-sm font-medium">
          Lost
        </span>
      ) : (
        <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-800 text-sm font-medium">
          New
        </span>
      )}
    </div>
  );
}