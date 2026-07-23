"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteLeadButton({
  leadId,
}: {
  leadId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function deleteLead() {
    const confirmed = window.confirm(
      "Are you sure you want to delete this lead?"
    );

    if (!confirmed) return;

    setLoading(true);

    await fetch("/api/delete-lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId }),
    });

    router.push("/leads");
  }

  return (
    <button
      onClick={deleteLead}
      disabled={loading}
      className="px-4 py-2.5 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition disabled:opacity-50"
    >
      {loading ? "Deleting..." : "Delete Lead"}
    </button>
  );
}