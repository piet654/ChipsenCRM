"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import CSVImportModal from "./CSVImportModal";

const SKIP_KEY = "chipsen_setup_skipped";

interface SetupStep {
  title: string;
  description: string;
  complete: boolean;
  action: React.ReactNode;
}

export default function SetupAssistant({ initialLeadCount }: { initialLeadCount: number }) {
  const router = useRouter();
  const [skipped, setSkipped] = useState(false);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [leadCount, setLeadCount] = useState(initialLeadCount);
  const [hasAnalysis, setHasAnalysis] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [runningAnalysis, setRunningAnalysis] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);

  // Read localStorage skip flag
  useEffect(() => {
    if (typeof window !== "undefined") {
      setSkipped(localStorage.getItem(SKIP_KEY) === "1");
    }
  }, []);

  // Fetch current state from Supabase via a lightweight API call
  useEffect(() => {
    async function fetchState() {
      try {
        const res = await fetch("/api/setup-status");
        if (!res.ok) return;
        const data = await res.json();
        setGmailConnected(!!data.gmailConnected);
        setLeadCount(data.leadCount ?? initialLeadCount);
        setHasAnalysis(!!data.hasAnalysis);
      } catch {
        // ignore — fallback to props
      }
    }
    fetchState();
  }, [initialLeadCount]);

  function handleSkip() {
    if (typeof window !== "undefined") {
      localStorage.setItem(SKIP_KEY, "1");
    }
    setSkipped(true);
  }

  async function runAnalysis() {
    setRunningAnalysis(true);
    setAnalysisProgress(0);
    try {
      // Fetch leads without a score
      const res = await fetch("/api/setup-status");
      if (!res.ok) return;
      const data = await res.json();
      const unscoredIds: string[] = data.unscoredLeadIds ?? [];
      if (!unscoredIds.length) {
        setHasAnalysis(true);
        setRunningAnalysis(false);
        return;
      }
      let done = 0;
      for (const id of unscoredIds) {
        await fetch("/api/generate-summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId: id }),
        });
        done++;
        setAnalysisProgress(Math.round((done / unscoredIds.length) * 100));
      }
      setHasAnalysis(true);
    } finally {
      setRunningAnalysis(false);
    }
  }

  if (skipped) return null;

  const completedSteps = [gmailConnected, leadCount > 0, hasAnalysis, hasAnalysis].filter(Boolean).length;

  const steps: SetupStep[] = [
    {
      title: "Connect Gmail",
      description: "Chipsen reads your email conversations to understand what's happening with each lead and prepare follow-ups in your voice.",
      complete: gmailConnected,
      action: (
        <a
          href="/settings"
          style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "9px 18px", borderRadius: 10,
            background: "#10B981", color: "white",
            fontSize: 14, fontWeight: 700, textDecoration: "none",
            transition: "background 0.15s",
          }}
        >
          Connect Gmail →
        </a>
      ),
    },
    {
      title: "Import your leads",
      description: "Upload a CSV export from your current tool, or add your first leads manually.",
      complete: leadCount > 0,
      action: (
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={() => setShowImport(true)}
            style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "9px 18px", borderRadius: 10,
              background: "#10B981", color: "white",
              fontSize: 14, fontWeight: 700, border: "none", cursor: "pointer",
            }}
          >
            Import Leads
          </button>
          <a
            href="/leads"
            style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "9px 18px", borderRadius: 10,
              background: "white", color: "#475569",
              fontSize: 14, fontWeight: 600, textDecoration: "none",
              border: "1px solid #E2E8F0",
            }}
          >
            Add Manually
          </a>
        </div>
      ),
    },
    {
      title: "Analyse your leads",
      description: "Chipsen scores each lead, identifies buying signals, and prepares recommendations.",
      complete: hasAnalysis,
      action: (
        <div>
          <button
            onClick={runAnalysis}
            disabled={runningAnalysis || leadCount === 0}
            style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "9px 18px", borderRadius: 10,
              background: leadCount === 0 ? "#F1F5F9" : "#10B981",
              color: leadCount === 0 ? "#94A3B8" : "white",
              fontSize: 14, fontWeight: 700, border: "none",
              cursor: runningAnalysis || leadCount === 0 ? "not-allowed" : "pointer",
              opacity: runningAnalysis ? 0.8 : 1,
            }}
          >
            {runningAnalysis ? (
              <>
                <svg style={{ width: 15, height: 15, animation: "spin 1s linear infinite" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                </svg>
                Analysing… {analysisProgress}%
              </>
            ) : "Run Analysis →"}
          </button>
          {leadCount === 0 && (
            <p style={{ fontSize: 12, color: "#94A3B8", marginTop: 8 }}>Import leads first to run analysis.</p>
          )}
        </div>
      ),
    },
    {
      title: "See your Focus",
      description: "Your first recommendations are ready. Chipsen will now highlight what deserves your attention each day.",
      complete: false,
      action: (
        <button
          onClick={() => router.push("/")}
          disabled={!hasAnalysis}
          style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "9px 18px", borderRadius: 10,
            background: hasAnalysis ? "#10B981" : "#F1F5F9",
            color: hasAnalysis ? "white" : "#94A3B8",
            fontSize: 14, fontWeight: 700, border: "none",
            cursor: hasAnalysis ? "pointer" : "not-allowed",
          }}
        >
          Open Dashboard →
        </button>
      ),
    },
  ];

  return (
    <>
      {showImport && (
        <CSVImportModal
          onClose={() => {
            setShowImport(false);
            // Re-check lead count
            fetch("/api/setup-status")
              .then(r => r.json())
              .then(d => {
                setLeadCount(d.leadCount ?? leadCount);
                setHasAnalysis(!!d.hasAnalysis);
              })
              .catch(() => {});
          }}
        />
      )}

      <div style={{
        background: "white",
        borderRadius: 20,
        border: "1px solid #E2E8F0",
        padding: "40px 48px",
        maxWidth: 600,
        margin: "0 auto",
        boxShadow: "0 1px 3px rgba(15,23,42,.06)",
      }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: "#10B981", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 8px" }}>
            Getting started
          </p>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "#0F172A", margin: "0 0 8px", letterSpacing: "-0.02em" }}>
            Let&apos;s get your AI working.
          </h1>
          <p style={{ fontSize: 15, color: "#64748B", margin: 0 }}>
            It only takes about 3 minutes.
          </p>
        </div>

        {/* Progress bar */}
        <div style={{ height: 4, background: "#F1F5F9", borderRadius: 999, marginBottom: 32 }}>
          <div style={{
            height: "100%", background: "#10B981", borderRadius: 999,
            width: `${(completedSteps / 4) * 100}%`,
            transition: "width 500ms ease",
          }} />
        </div>

        {/* Steps */}
        {steps.map((step, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              gap: 16,
              paddingBottom: i < 3 ? 24 : 0,
              marginBottom: i < 3 ? 24 : 0,
              borderBottom: i < 3 ? "1px solid #F1F5F9" : "none",
            }}
          >
            {/* Step indicator */}
            <div style={{
              width: 32, height: 32, borderRadius: "50%",
              background: step.complete ? "#10B981" : "#F1F5F9",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0, marginTop: 2,
            }}>
              {step.complete
                ? (
                  <svg style={{ width: 16, height: 16, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )
                : <span style={{ fontSize: 13, fontWeight: 700, color: "#94A3B8" }}>{i + 1}</span>
              }
            </div>

            {/* Content */}
            <div style={{ flex: 1 }}>
              <p style={{
                fontSize: 15, fontWeight: 700,
                color: step.complete ? "#94A3B8" : "#0F172A",
                margin: "0 0 4px",
                textDecoration: step.complete ? "line-through" : "none",
              }}>
                {step.title}
              </p>
              {!step.complete && (
                <>
                  <p style={{ fontSize: 13, color: "#64748B", margin: "0 0 14px", lineHeight: 1.6 }}>
                    {step.description}
                  </p>
                  {step.action}
                </>
              )}
            </div>
          </div>
        ))}

        {/* Skip link */}
        <div style={{ marginTop: 28, textAlign: "center" }}>
          <button
            onClick={handleSkip}
            style={{
              background: "none", border: "none", cursor: "pointer",
              fontSize: 13, color: "#94A3B8",
              textDecoration: "underline", textDecorationColor: "#CBD5E1",
            }}
          >
            Skip setup
          </button>
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </>
  );
}
