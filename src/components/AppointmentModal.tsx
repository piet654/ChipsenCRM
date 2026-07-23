"use client";

import { useState } from "react";
import ConfirmModal from "./ConfirmModal";
import { useProperties } from "@/lib/useProperties";
import { useToast } from "./ui/Toast";
import MessageComposerModal from "./MessageComposerModal";

const STATUS_OPTIONS = ["scheduled", "completed", "no_show", "cancelled"];
const APPOINTMENT_TYPES = ["Property Viewing", "Follow-up Call", "Meeting", "Online"];

function usesPropertyLocation(type: string) {
  return type === "Property Viewing" || type === "Online";
}

function toDateInputValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toTimeInputValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AppointmentModal({
  leads,
  fixedLeadId,
  leadEmail,
  appointment,
  defaultDate,
  agentName,
  onClose,
  onSaved,
}: {
  leads: { id: string; name: string }[];
  fixedLeadId?: string;
  leadEmail?: string | null;
  appointment?: any | null;
  defaultDate?: Date | null;
  agentName: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEditing = !!appointment;
  const initialDate = appointment ? new Date(appointment.scheduled_at) : defaultDate || new Date();

  const [leadId, setLeadId] = useState(fixedLeadId || appointment?.lead_id || "");
  const [leadQuery, setLeadQuery] = useState(() => {
    if (fixedLeadId) return "";
    const initialId = appointment?.lead_id;
    return leads.find((l) => l.id === initialId)?.name || "";
  });
  const [showLeadDropdown, setShowLeadDropdown] = useState(false);
  const [title, setTitle] = useState(() =>
    APPOINTMENT_TYPES.includes(appointment?.title) ? appointment.title : "Property Viewing"
  );
  const [date, setDate] = useState(toDateInputValue(initialDate));
  const [time, setTime] = useState(toTimeInputValue(initialDate));
  const [duration, setDuration] = useState(String(appointment?.duration_minutes || 30));
  const [location, setLocation] = useState(appointment?.location || "");
  const [showPropertyDropdown, setShowPropertyDropdown] = useState(false);
  const [notes, setNotes] = useState(appointment?.notes || "");
  const [status, setStatus] = useState(appointment?.status || "scheduled");
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [reminderState, setReminderState] = useState<"idle" | "sent">("idle");
  const [showEmailComposer, setShowEmailComposer] = useState(false);
  const [saveError, setSaveError] = useState("");

  const properties = useProperties();
  const isPropertyLocation = usesPropertyLocation(title);
  const showToast = useToast();

  const filteredLeads = leads.filter((l) =>
    l.name.toLowerCase().includes(leadQuery.toLowerCase())
  );
  const filteredProperties = properties.filter((p) =>
    p.name.toLowerCase().includes(location.toLowerCase())
  );

  function handleTypeChange(nextType: string) {
    if (usesPropertyLocation(title) !== usesPropertyLocation(nextType)) {
      setLocation("");
    }
    setTitle(nextType);
  }

  async function handleSave() {
    if (!leadId || !date || !time) return;
    setSaving(true);
    setSaveError("");
    const scheduledAt = new Date(`${date}T${time}`).toISOString();

    const res = isEditing
      ? await fetch("/api/update-appointment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            appointmentId: appointment.id,
            title,
            scheduled_at: scheduledAt,
            duration_minutes: Number(duration) || 30,
            location,
            notes,
            status,
          }),
        })
      : await fetch("/api/new-appointment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            leadId,
            title,
            scheduledAt,
            durationMinutes: Number(duration) || 30,
            location,
            notes,
            agentName,
          }),
        });

    const data = await res.json();
    if (!res.ok || data.error) {
      setSaving(false);
      setSaveError(data.error || "Something went wrong saving this appointment.");
      return;
    }

    if (isPropertyLocation && location.trim() && leadId) {
      await fetch("/api/update-lead-field", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, field: "property", value: location.trim() }),
      });
    }

    setSaving(false);
    showToast(isEditing ? "Appointment updated" : "Appointment created");
    onSaved();
    onClose();
  }

  async function handleDelete() {
    setShowDeleteConfirm(false);
    await fetch("/api/delete-appointment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appointmentId: appointment.id }),
    });
    showToast("Appointment deleted");
    onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-modal-backdrop" onClick={onClose} />

      <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-8 max-h-[90vh] overflow-y-auto animate-modal-panel">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-6">
          {isEditing ? "Edit Appointment" : "New Appointment"}
        </h2>

        <div className="space-y-4">
          {!fixedLeadId && (
            <div className="relative">
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Lead</label>
              <input
                value={leadQuery}
                onChange={(e) => {
                  setLeadQuery(e.target.value);
                  setLeadId("");
                  setShowLeadDropdown(true);
                }}
                onFocus={() => setShowLeadDropdown(true)}
                onBlur={() => setTimeout(() => setShowLeadDropdown(false), 150)}
                placeholder="Search leads..."
                className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-lg px-3 py-2 outline-none focus:border-teal-400"
              />
              {showLeadDropdown && (
                <div className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white dark:bg-gray-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg">
                  {filteredLeads.length === 0 ? (
                    <p className="text-sm text-slate-400 dark:text-slate-500 px-3 py-2">No matching leads</p>
                  ) : (
                    filteredLeads.map((l) => (
                      <button
                        type="button"
                        key={l.id}
                        onMouseDown={() => {
                          setLeadId(l.id);
                          setLeadQuery(l.name);
                          setShowLeadDropdown(false);
                        }}
                        className={`block w-full text-left px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                          l.id === leadId ? "bg-teal-50 text-teal-700 font-medium" : "text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {l.name}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Type</label>
            <select
              value={title}
              onChange={(e) => handleTypeChange(e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-lg px-3 py-2 outline-none focus:border-teal-400"
            >
              {APPOINTMENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-lg px-3 py-2 outline-none focus:border-teal-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Time</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-lg px-3 py-2 outline-none focus:border-teal-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Duration (min)</label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-lg px-3 py-2 outline-none focus:border-teal-400"
              />
            </div>
            <div className="relative">
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isPropertyLocation ? "Property" : "Location"}
              </label>
              {isPropertyLocation ? (
                <>
                  <input
                    value={location}
                    onChange={(e) => {
                      setLocation(e.target.value);
                      setShowPropertyDropdown(true);
                    }}
                    onFocus={() => setShowPropertyDropdown(true)}
                    onBlur={() => setTimeout(() => setShowPropertyDropdown(false), 150)}
                    placeholder="Search properties..."
                    className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-lg px-3 py-2 outline-none focus:border-teal-400"
                  />
                  {showPropertyDropdown && (
                    <div className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white dark:bg-gray-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg">
                      {filteredProperties.length === 0 ? (
                        <p className="text-sm text-slate-400 dark:text-slate-500 px-3 py-2">No matching properties</p>
                      ) : (
                        filteredProperties.map((p) => (
                          <button
                            type="button"
                            key={p.id}
                            onMouseDown={() => {
                              setLocation(p.name);
                              setShowPropertyDropdown(false);
                            }}
                            className={`block w-full text-left px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                              p.name === location ? "bg-teal-50 text-teal-700 font-medium" : "text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {p.name}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </>
              ) : (
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Office, meeting address..."
                  className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-lg px-3 py-2 outline-none focus:border-teal-400"
                />
              )}
            </div>
          </div>

          {isEditing && (
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-lg px-3 py-2 outline-none focus:border-teal-400"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s.replace("_", " ")}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-lg px-3 py-2 outline-none focus:border-teal-400 resize-none"
            />
          </div>

          {isEditing && leadEmail && (
            <div className="border-t pt-4">
              <button
                type="button"
                onClick={() => setShowEmailComposer(true)}
                disabled={reminderState === "sent"}
                className="text-sm font-semibold text-teal-600 hover:text-teal-700 disabled:opacity-50"
              >
                {reminderState === "sent"
                  ? "Reminder sent ✓"
                  : "Compose reminder email"}
              </button>
              {appointment?.reminder_sent_at && reminderState === "idle" && (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  Last reminder sent {new Date(appointment.reminder_sent_at).toLocaleString("en-IE")}
                </p>
              )}
            </div>
          )}
          {isEditing && !leadEmail && (
            <p className="text-xs text-slate-400 dark:text-slate-500 border-t pt-4">
              This lead has no email on file, so a reminder can&apos;t be sent.
            </p>
          )}
        </div>

        {saveError && (
          <p className="mt-4 text-sm text-red-600">{saveError}</p>
        )}

        <div className="flex gap-3 mt-8">
          {isEditing && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="px-4 py-2.5 rounded-xl border border-red-200 text-red-600 font-medium hover:bg-red-50 transition"
            >
              Delete
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !leadId}
            className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-500 text-white font-medium hover:bg-emerald-600 transition disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      {showDeleteConfirm && (
        <ConfirmModal
          title="Delete this appointment?"
          message="This action cannot be undone."
          confirmLabel="Delete"
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}

      {showEmailComposer && appointment && (
        <MessageComposerModal
          channel="email"
          leadId={appointment.lead_id}
          appointmentId={appointment.id}
          recipientLabel={leadEmail ?? ""}
          onClose={() => setShowEmailComposer(false)}
          onSent={() => {
            setReminderState("sent");
            setShowEmailComposer(false);
            onSaved();
          }}
        />
      )}
    </div>
  );
}

