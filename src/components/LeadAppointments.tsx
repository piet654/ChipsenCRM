"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AppointmentModal from "./AppointmentModal";

const STATUS_COLORS: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-700",
  completed: "bg-emerald-100 text-emerald-700",
  no_show: "bg-amber-100 text-amber-700",
  cancelled: "bg-slate-200 text-slate-500",
};

export default function LeadAppointments({
  leadId,
  leadEmail,
  agentName,
  appointments,
}: {
  leadId: string;
  leadEmail?: string | null;
  agentName: string;
  appointments: any[];
}) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);

  function openCreate() {
    setEditing(null);
    setShowModal(true);
  }

  function openEdit(appt: any) {
    setEditing(appt);
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditing(null);
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm p-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">📅 Appointments</h2>
        <button
          onClick={openCreate}
          className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-600 transition"
        >
          + Schedule
        </button>
      </div>

      {appointments.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500 py-6 text-center">No appointments scheduled yet</p>
      ) : (
        <div className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
          {appointments.map((appt) => (
            <button
              key={appt.id}
              onClick={() => openEdit(appt)}
              className="flex items-center gap-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 -mx-2 px-2 rounded-lg transition"
            >
              <div className="flex flex-col items-center justify-center w-14 h-14 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 flex-shrink-0">
                <span className="text-xs font-semibold">
                  {new Date(appt.scheduled_at).toLocaleDateString("en-IE", { month: "short" })}
                </span>
                <span className="text-lg font-bold leading-none">
                  {new Date(appt.scheduled_at).getDate()}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{appt.title}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {new Date(appt.scheduled_at).toLocaleTimeString("en-IE", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {appt.location ? ` · ${appt.location}` : ""}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                  STATUS_COLORS[appt.status] || STATUS_COLORS.scheduled
                }`}
              >
                {appt.status.replace("_", " ")}
              </span>
            </button>
          ))}
        </div>
      )}

      {showModal && (
        <AppointmentModal
          leads={[]}
          fixedLeadId={leadId}
          leadEmail={leadEmail}
          appointment={editing}
          defaultDate={new Date()}
          agentName={agentName}
          onClose={closeModal}
          onSaved={() => router.refresh()}
        />
      )}
    </div>
  );
}
