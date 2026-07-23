"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Match = {
  lead_id: string;
  name: string;
  status: string;
  lead_score: number | null;
  match_score: number;
  reasoning: string;
};

function MatchScoreBadge({ score }: { score: number }) {
  const className =
    score >= 80
      ? "bg-green-100 text-green-700"
      : score >= 60
      ? "bg-blue-100 text-blue-700"
      : score >= 40
      ? "bg-yellow-100 text-yellow-700"
      : "bg-slate-100 text-slate-600";

  return (
    <span className={`${className} px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap`}>
      {score}% match
    </span>
  );
}

export default function LeadMatchesModal({
  property,
  onClose,
}: {
  property: { id: string; name: string };
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadMatches() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/match-leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ propertyId: property.id }),
        });
        const result = await response.json();
        if (cancelled) return;
        if (result.error) {
          setError(result.error);
        } else {
          setMatches(result.matches ?? []);
        }
      } catch {
        if (!cancelled) setError("Failed to find matching leads.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadMatches();
    return () => {
      cancelled = true;
    };
  }, [property.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-modal-backdrop" onClick={onClose} />

      <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-xl mx-4 p-8 max-h-[85vh] overflow-y-auto animate-modal-panel">
        <div className="flex items-start justify-between mb-1">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <svg className="w-5 h-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
              </svg>
              Best-Fit Leads
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">For {property.name}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 flex-shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mt-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-14 text-slate-400 dark:text-slate-500">
              <svg className="w-6 h-6 animate-spin mb-3" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              <p className="text-sm">Analyzing your leads...</p>
            </div>
          )}

          {!loading && error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          {!loading && !error && matches.length === 0 && (
            <div className="text-center py-14 text-slate-400 dark:text-slate-500 text-sm">
              No strong matches found among your active leads.
            </div>
          )}

          {!loading && !error && matches.length > 0 && (
            <div className="flex flex-col gap-3">
              {matches.map((match, i) => (
                <Link
                  key={match.lead_id}
                  href={`/leads/${match.lead_id}`}
                  className="block border border-slate-100 dark:border-slate-800 rounded-xl p-4 hover:border-blue-200 hover:bg-teal-50/40 transition"
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {i + 1}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">{match.name}</span>
                    </div>
                    <MatchScoreBadge score={match.match_score} />
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed ml-8">{match.reasoning}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
