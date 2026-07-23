"use client";

export default function StatusDropdown({
  leadId,
  currentStatus,
}: {
  leadId: string;
  currentStatus: string;
}) {
  async function updateStatus(
    e: React.ChangeEvent<HTMLSelectElement>
  ) {
    const status = e.target.value;

    await fetch("/api/update-status", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        leadId,
        status,
      }),
    });

    window.location.reload();
  }

  return (
    <select
      className=" w-full
    rounded-lg
    border
    border-gray-300
    dark:border-slate-600
    bg-white
    dark:bg-gray-900
    px-4
    py-3
    shadow-sm
    focus:border-teal-500
    focus:outline-none
    focus:ring-2
    focus:ring-blue-200"
      defaultValue={currentStatus}
      onChange={updateStatus}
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