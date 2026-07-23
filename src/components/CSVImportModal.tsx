"use client";
import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";

// ── Chipsen fields available for mapping ─────────────────────────────────────
const CHIPSEN_FIELDS = [
  { value: "name",              label: "Full Name" },
  { value: "first_name",        label: "First Name" },
  { value: "last_name",         label: "Last Name" },
  { value: "email",             label: "Email" },
  { value: "phone",             label: "Phone" },
  { value: "budget",            label: "Budget" },
  { value: "timeline",          label: "Timeline" },
  { value: "financing",         label: "Financing" },
  { value: "motivation",        label: "Motivation" },
  { value: "property",          label: "Property Interest" },
  { value: "status",            label: "Status" },
  { value: "lead_source",       label: "Lead Source" },
  { value: "notes",             label: "Notes" },
  { value: "agent",             label: "Assigned Agent" },
  { value: "lead_score",        label: "Lead Score (0–10)" },
  { value: "company",           label: "Company" },
  { value: "job_title",         label: "Job Title" },
  { value: "last_contact_date", label: "Last Activity Date" },
  { value: "skip",              label: "— Skip —" },
];

// ── Field Recognition Engine ──────────────────────────────────────────────────

// Level 1 & 2: Comprehensive alias dictionary
// All values are pre-normalized (lowercase, no spaces/punctuation)
const FIELD_ALIASES: Record<string, string[]> = {
  name: [
    "name", "fullname", "contactname", "customername", "personname",
    "clientname", "leadname", "buyer", "contact", "customer", "person",
    "client", "volledigenaam", "naam", "buyername", "leadname",
  ],
  first_name: [
    "firstname", "voornaam", "givenname", "contactfirstname", "fname",
    "forename", "prenom", "firstnames",
  ],
  last_name: [
    "lastname", "surname", "familyname", "achternaam", "lname",
    "contactlastname", "lastn",
  ],
  email: [
    "email", "emailaddress", "primaryemail", "workemail", "emailadres",
    "mail", "contactemail", "emailaddresses", "businessemail",
    "contactemailaddress",
  ],
  phone: [
    "phone", "mobile", "telephone", "cell", "phonenumber", "mobiel",
    "telefoon", "cellphone", "mobilephone", "phonenr", "telefoonnummer",
    "telnr", "phoneno", "contactphone", "directphone",
  ],
  budget: [
    "budget", "maximumbudget", "maxbudget", "pricerange", "askingbudget",
    "maxprice", "purchasebudget", "buyingbudget", "budgetmax",
    "budgeteur", "budgetrange",
  ],
  timeline: [
    "timeline", "movingdate", "moveby", "deadline", "whenmoving",
    "expectedmovedate", "movedate", "targetdate", "purchasetimeline",
    "movein", "moveindate",
  ],
  financing: [
    "financing", "financiering", "mortgage", "hypotheek", "financingstatus",
    "financingtype", "lender", "mortgagestatus", "loanstatus",
    "preapproval", "mortgageapproval",
  ],
  motivation: [
    "motivation", "reason", "whybuying", "buyingreason", "motivatie",
    "purchasereason", "buyingmotivation", "movingmotivation",
  ],
  property: [
    "property", "propertytype", "propertyinterest", "woningtype",
    "housetype", "typeofproperty", "homepreference", "propertypreference",
    "preferredproperty", "propertytypeinterest", "hometypeinterest",
  ],
  status: [
    "status", "leadstatus", "stage", "pipelinestage", "contactstage",
    "dealstage", "pipedrivestage", "leadstage",
  ],
  lead_source: [
    "leadsource", "source", "origin", "channel", "sourcechannel",
    "trafficsource", "leadorigin", "acquisitionsource", "refsource",
    "referralsource", "referrer",
  ],
  notes: [
    "notes", "opmerkingen", "remarks", "comments", "description",
    "extra", "additionalinfo", "details", "memo", "notepad",
    "internalcomments", "additionaldetails",
  ],
  agent: [
    "agent", "owner", "assignedagent", "hubspotowner", "salesperson",
    "salesrep", "broker", "agentname", "makelaar", "assignedto",
    "responsible", "crmowner", "pipedriveowner", "accountowner",
    "dealowner", "contactowner",
  ],
  lead_score: [
    "leadscore", "score", "aiscore", "qualityscore", "rating",
    "leadrating", "airating", "leadscorenumber",
  ],
  company: [
    "company", "companyname", "organization", "organisation", "employer",
    "bedrijf", "organisatie", "firm", "business",
  ],
  job_title: [
    "jobtitle", "title", "role", "position", "function", "occupation",
    "jobrole", "contactjobtitle", "functie", "beroep",
  ],
  last_contact_date: [
    "lastactivitydate", "lastactivity", "lastcontactdate", "lastcontact",
    "lastreply", "lastcommunication", "recentactivity", "lastinteraction",
    "lastactivityat", "lastengagement",
  ],
};

// Normalize: lowercase, collapse all non-alphanumeric to nothing
function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\s_\-\.\(\)€$\/\\,!?]+/g, "")
    .replace(/[^a-z0-9]/g, "");
}

// Sørensen–Dice coefficient on bigrams (0–1)
function bigramSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bigrams = (s: string) => {
    const set = new Set<string>();
    for (let i = 0; i < s.length - 1; i++) set.add(s[i] + s[i + 1]);
    return set;
  };
  const aB = bigrams(a);
  const bB = bigrams(b);
  let inter = 0;
  for (const bg of aB) if (bB.has(bg)) inter++;
  return (2 * inter) / (aB.size + bB.size);
}

// Level 4: Detect field from data values
function detectFromValues(values: string[]): { field: string | null; confidence: number; reason: string } {
  const nonEmpty = values.filter(v => v.trim().length > 0);
  if (nonEmpty.length < 3) return { field: null, confidence: 0, reason: "" };

  // Email: contains @ and a valid domain
  const emailRe = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
  const emailRatio = nonEmpty.filter(v => emailRe.test(v.trim())).length / nonEmpty.length;
  if (emailRatio >= 0.75) {
    return { field: "email", confidence: Math.min(99, Math.round(emailRatio * 100)), reason: "Detected from email address values" };
  }

  // Phone: Dutch +31, international +XX, or local 0X formats
  const phoneRe = /^(\+31|0031|\+[1-9]\d{1,2})[0-9\s\-\.]{7,13}$|^0[0-9\s\-\.]{8,12}$/;
  const phoneRatio = nonEmpty.filter(v => phoneRe.test(v.trim())).length / nonEmpty.length;
  if (phoneRatio >= 0.55) {
    return { field: "phone", confidence: Math.min(96, Math.round(phoneRatio * 105)), reason: "Detected from phone number format" };
  }

  // Budget: large numeric values (100k–15M), possibly with €/$ or commas
  const budgetVals = nonEmpty.filter(v => {
    const clean = v.replace(/[€$\s,]/g, "").replace(/\./g, "");
    const num = parseFloat(clean);
    return !isNaN(num) && num >= 50000 && num <= 15000000;
  });
  if (budgetVals.length / nonEmpty.length >= 0.65) {
    return { field: "budget", confidence: 88, reason: "Numeric values in property budget range" };
  }

  // Lead score: numbers 0–10
  const scoreVals = nonEmpty.filter(v => {
    const num = parseFloat(v.trim());
    return !isNaN(num) && num >= 0 && num <= 10 && v.trim().length <= 4;
  });
  if (scoreVals.length / nonEmpty.length >= 0.8 && scoreVals.length >= 3) {
    return { field: "lead_score", confidence: 80, reason: "Numeric values between 0–10" };
  }

  // Full name: two capitalised words (handles accented chars)
  const fullNameRe = /^[A-ZÀ-ɏ][a-zÀ-ɏ]+ [A-ZÀ-ɏ][a-zÀ-ɏ]+/;
  const nameRatio = nonEmpty.filter(v => fullNameRe.test(v.trim())).length / nonEmpty.length;
  if (nameRatio >= 0.75) {
    return { field: "name", confidence: Math.round(nameRatio * 90), reason: "Values match full name pattern" };
  }

  // First name: single capitalised word, no digits
  const firstNameRe = /^[A-ZÀ-ɏ][a-zÀ-ɏ]{1,18}$/;
  const firstRatio = nonEmpty.filter(v => firstNameRe.test(v.trim())).length / nonEmpty.length;
  if (firstRatio >= 0.85) {
    return { field: "first_name", confidence: 75, reason: "Values look like first names" };
  }

  // Status: short values matching known pipeline labels
  const knownStatuses = new Set([
    "new", "contacted", "won", "lost", "appointmentbooked", "open", "closed",
    "active", "inactive", "inprogress", "connected", "unqualified",
    "nieuw", "verkocht", "inactief", "lead", "opportunity", "customer",
  ]);
  const statusRatio = nonEmpty.filter(v => knownStatuses.has(normalize(v))).length / nonEmpty.length;
  if (statusRatio >= 0.5 && nonEmpty.length >= 3) {
    return { field: "status", confidence: 80, reason: "Values match known pipeline status labels" };
  }

  return { field: null, confidence: 0, reason: "" };
}

export interface ColumnDetection {
  header: string;
  detectedField: string;
  confidence: number;
  reason: string;
  source: "alias" | "fuzzy" | "values" | "none";
}

// Main detection: alias match → fuzzy match → value inspection → skip
function detectField(header: string, sampleValues: string[]): ColumnDetection {
  const norm = normalize(header);

  // Level 1 & 2: Exact alias match after normalization
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    if (aliases.includes(norm)) {
      return { header, detectedField: field, confidence: 99, reason: "Matched from column name", source: "alias" };
    }
  }

  // Level 3: Fuzzy match against all aliases (Sørensen–Dice ≥ 0.82)
  let bestFuzzy = { field: "skip", score: 0, alias: "" };
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    for (const alias of aliases) {
      const score = bigramSimilarity(norm, alias);
      if (score > bestFuzzy.score) bestFuzzy = { field, score, alias };
    }
  }
  if (bestFuzzy.score >= 0.82) {
    return {
      header,
      detectedField: bestFuzzy.field,
      confidence: Math.round(bestFuzzy.score * 100),
      reason: `Close match to "${bestFuzzy.alias}"`,
      source: "fuzzy",
    };
  }

  // Level 4: Infer from data values
  const valueResult = detectFromValues(sampleValues);
  if (valueResult.field && valueResult.confidence >= 70) {
    return { header, detectedField: valueResult.field, confidence: valueResult.confidence, reason: valueResult.reason, source: "values" };
  }

  return { header, detectedField: "skip", confidence: 0, reason: "No match found", source: "none" };
}

// Classify why a column is being ignored — shown in the "Ignored" section
function getSkipReason(header: string): string {
  const n = normalize(header);
  if (["recordid", "id", "contactid", "crmid", "uid", "externalid"].includes(n)) return "Database identifier";
  if (["company", "organization", "employer", "companyname"].includes(n)) return "Not used by Chipsen";
  if (["jobtitle", "title", "role", "position", "occupation"].includes(n)) return "Not used by Chipsen";
  if (n.includes("lifecyclestage")) return "CRM-specific field";
  if (n.includes("hubspot") || n.includes("pipedrive") || n.includes("salesforce")) return "CRM-specific field";
  if (["city", "country", "state", "province", "region", "zipcode", "postal", "address"].some(k => n.includes(k))) return "Location data";
  if (n === "createdate" || n === "createdat" || n === "createddate" || n === "createdtime") return "System metadata";
  if (n.includes("modif") || n.includes("lastupdat")) return "Historical metadata";
  if (n.includes("lastactivity")) return "Historical metadata";
  if (n.includes("date") || n.includes("time") || n.includes("timestamp")) return "Timestamp field";
  return "Not needed for import";
}

export interface ImportSummary {
  imported: number;
  autoMapped: number;
  manualMapped: number;
  missingPhone: number;
  missingEmail: number;
}

// ── CSV parser ────────────────────────────────────────────────────────────────
function parseCSV(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const normalised = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  // Strip BOM
  const stripped = normalised.startsWith("﻿") ? normalised.slice(1) : normalised;
  const lines = stripped.trim().split("\n");
  if (lines.length < 2) return { headers: [], rows: [] };

  function parseLine(line: string): string[] {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (const char of line) {
      if (char === '"') { inQuotes = !inQuotes; continue; }
      if (char === "," && !inQuotes) { result.push(current.trim()); current = ""; continue; }
      current += char;
    }
    result.push(current.trim());
    return result;
  }

  const headers = parseLine(lines[0]);
  const rows = lines.slice(1)
    .map(line => {
      const values = parseLine(line);
      return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""]));
    })
    .filter(row => Object.values(row).some(v => v));

  return { headers, rows };
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function CSVImportModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isDragOver, setIsDragOver] = useState(false);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [detections, setDetections] = useState<ColumnDetection[]>([]);
  const [showIgnored, setShowIgnored] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Current mapping derived from detections
  const mapping = Object.fromEntries(detections.map(d => [d.header, d.detectedField]));

  function handleFile(file: File) {
    if (!file.name.endsWith(".csv")) { setError("Please upload a .csv file"); return; }
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const parsed = parseCSV(text);
      if (!parsed.headers.length) { setError("Could not parse CSV. Make sure it has a header row."); return; }
      // Run detection engine on all columns using first 20 rows as samples
      const detected = parsed.headers.map(h => {
        const sampleValues = parsed.rows.slice(0, 20).map(r => r[h] ?? "");
        return detectField(h, sampleValues);
      });
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setDetections(detected);
      setStep(2);
    };
    reader.readAsText(file, "UTF-8");
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, []);
  const onDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); }, []);
  const onDragLeave = useCallback(() => setIsDragOver(false), []);

  function updateDetection(header: string, newField: string) {
    setDetections(prev => prev.map(d =>
      d.header === header
        ? { ...d, detectedField: newField, reason: "Manually assigned", source: "alias" as const, confidence: 100 }
        : d
    ));
  }

  // Build mapped rows — merges first+last → name, appends duplicate "notes" columns
  function getMappedRows(): Record<string, string>[] {
    return rows.map(row => {
      const mapped: Record<string, string> = {};
      for (const det of detections) {
        const field = det.detectedField;
        if (!field || field === "skip") continue;
        const val = (row[det.header] ?? "").trim();
        if (!val) continue;
        if (field === "notes" && mapped.notes) {
          mapped.notes = `${mapped.notes} · ${val}`;
        } else if (!mapped[field]) {
          mapped[field] = val;
        }
      }
      // Merge first_name + last_name → name
      if (!mapped.name && (mapped.first_name || mapped.last_name)) {
        mapped.name = [mapped.first_name, mapped.last_name].filter(Boolean).join(" ").trim();
      }
      delete mapped.first_name;
      delete mapped.last_name;
      return mapped;
    });
  }

  async function handleImport() {
    setImporting(true);
    setError(null);
    try {
      const mappedRows = getMappedRows();
      const validRows = mappedRows.filter(r => r.name?.trim());

      const res = await fetch("/api/import-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: mappedRows }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Import failed"); setImporting(false); return; }

      // Compute data-quality summary from the valid rows
      const autoMapped = detections.filter(d => d.detectedField !== "skip" && d.source !== "none" && d.reason !== "Manually assigned").length;
      const manualMapped = detections.filter(d => d.detectedField !== "skip" && d.reason === "Manually assigned").length;
      const missingPhone = validRows.filter(r => !r.phone?.trim()).length;
      const missingEmail = validRows.filter(r => !r.email?.trim()).length;

      setImportSummary({ imported: data.imported, autoMapped, manualMapped, missingPhone, missingEmail });
      router.refresh();
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setImporting(false);
    }
  }

  const mappedRows = step === 3 ? getMappedRows() : [];
  const validCount = mappedRows.filter(r => r.name?.trim()).length;
  const previewRows = mappedRows.slice(0, 5);

  const importingDetections = detections.filter(d => d.detectedField !== "skip");
  const ignoredDetections   = detections.filter(d => d.detectedField === "skip");
  const detectedCount = importingDetections.length;
  const highConfCount = importingDetections.filter(d => d.confidence >= 90).length;

  // Fields to show in preview table (exclude meta fields, show "name" even if merged)
  const mappingVals = Object.values(mapping);
  const hasMergedName = mappingVals.includes("first_name") || mappingVals.includes("last_name");
  const previewFields = CHIPSEN_FIELDS.filter(f =>
    f.value !== "skip" && f.value !== "first_name" && f.value !== "last_name" &&
    mappingVals.includes(f.value)
  );
  if (hasMergedName && !previewFields.find(f => f.value === "name")) {
    previewFields.unshift({ value: "name", label: "Full Name" });
  }

  const hasNameMapped = mappingVals.some(v => ["name", "first_name", "last_name"].includes(v));

  function StepDot({ n, label }: { n: number; label: string }) {
    const active = step === n, done = step > n;
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ width: 28, height: 28, borderRadius: "50%", background: done ? "#10B981" : active ? "#0F172A" : "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          {done ? (
            <svg style={{ width: 14, height: 14, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          ) : <span style={{ fontSize: 12, fontWeight: 700, color: active ? "white" : "#94A3B8" }}>{n}</span>}
        </div>
        <span style={{ fontSize: 13, fontWeight: active ? 700 : 500, color: active ? "#0F172A" : done ? "#10B981" : "#94A3B8" }}>{label}</span>
      </div>
    );
  }

  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(15,23,42,0.45)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ background: "white", borderRadius: 20, maxWidth: 700, width: "calc(100% - 32px)", boxShadow: "0 20px 60px rgba(15,23,42,0.18)", maxHeight: "90vh", overflow: "hidden", display: "flex", flexDirection: "column" }}>

        {/* Header */}
        <div style={{ padding: "24px 28px 20px", borderBottom: "1px solid #F1F5F9" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: "#0F172A", margin: 0 }}>Import Leads from CSV</h2>
              <p style={{ fontSize: 13, color: "#64748B", margin: "4px 0 0" }}>
                {step === 2
                  ? highConfCount === detectedCount && detectedCount > 0
                    ? `All importable fields detected automatically · ${detectedCount} field${detectedCount !== 1 ? "s" : ""} importing · ${ignoredDetections.length} CRM-specific field${ignoredDetections.length !== 1 ? "s" : ""} ignored`
                    : `${detectedCount} field${detectedCount !== 1 ? "s" : ""} will be imported · ${ignoredDetections.length} ignored · ${rows.length} contacts found`
                  : "Fields are detected automatically — review before importing."}
              </p>
            </div>
            <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "#94A3B8", borderRadius: 8, flexShrink: 0 }}>
              <svg style={{ width: 20, height: 20 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <StepDot n={1} label="Upload" />
            <div style={{ flex: 1, height: 1, background: step > 1 ? "#10B981" : "#E2E8F0" }} />
            <StepDot n={2} label="Review Mapping" />
            <div style={{ flex: 1, height: 1, background: step > 2 ? "#10B981" : "#E2E8F0" }} />
            <StepDot n={3} label="Import" />
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: "24px 28px", overflowY: "auto", flex: 1 }}>

          {/* ── STEP 1: Upload ── */}
          {step === 1 && (
            <div>
              <div
                onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave}
                onClick={() => fileInputRef.current?.click()}
                style={{ border: `2px dashed ${isDragOver ? "#10B981" : "#CBD5E1"}`, borderRadius: 14, height: 200, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, cursor: "pointer", background: isDragOver ? "#F0FDF9" : "#F8FAFC", transition: "all 0.15s" }}
              >
                <div style={{ width: 44, height: 44, borderRadius: 12, background: isDragOver ? "#D1FAE5" : "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg style={{ width: 22, height: 22, color: isDragOver ? "#10B981" : "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                  </svg>
                </div>
                <div style={{ textAlign: "center" }}>
                  <p style={{ fontSize: 14, fontWeight: 600, color: "#0F172A", margin: "0 0 4px" }}>Drop your CSV here or click to browse</p>
                  <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>HubSpot · Pipedrive · Excel · Dutch CRM exports — all detected automatically</p>
                </div>
              </div>
              <input ref={fileInputRef} type="file" accept=".csv" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
              {error && <p style={{ fontSize: 13, color: "#EF4444", marginTop: 12, textAlign: "center" }}>{error}</p>}
              <div style={{ marginTop: 16, padding: "12px 16px", background: "#F8FAFC", borderRadius: 10, border: "1px solid #E2E8F0" }}>
                <p style={{ fontSize: 12, color: "#64748B", margin: 0 }}>
                  <strong style={{ color: "#475569" }}>Field detection</strong> works with any column naming convention. Columns are matched by name, fuzzy similarity, and data pattern — no manual mapping needed for standard exports.
                </p>
              </div>
            </div>
          )}

          {/* ── STEP 2: Review Mapping ── */}
          {step === 2 && (
            <div>

              {/* ── Section A: Importing ── */}
              <div style={{ border: "1px solid #A7F3D0", borderRadius: 12, overflow: "hidden", marginBottom: 12 }}>
                {/* Section header */}
                <div style={{ background: "#F0FDF9", padding: "10px 14px", borderBottom: "1px solid #A7F3D0", display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#059669", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    Importing — {importingDetections.length} field{importingDetections.length !== 1 ? "s" : ""}
                  </span>
                </div>

                {importingDetections.length === 0 ? (
                  <div style={{ padding: "16px 14px", background: "#FFFBEB" }}>
                    <p style={{ fontSize: 13, color: "#92400E", margin: 0 }}>
                      No fields detected yet. Use the dropdowns in the Ignored section below to map columns manually.
                    </p>
                  </div>
                ) : (
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ background: "#F8FAFC" }}>
                        <th style={{ padding: "8px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", borderBottom: "1px solid #E2E8F0", width: "30%" }}>CSV Column</th>
                        <th style={{ padding: "8px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", borderBottom: "1px solid #E2E8F0", width: "26%" }}>Chipsen Field</th>
                        <th style={{ padding: "8px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", borderBottom: "1px solid #E2E8F0" }}>Confidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importingDetections.map((det, i) => {
                        const isHigh = det.confidence >= 90;
                        const isMed  = det.confidence >= 70 && !isHigh;
                        const confColor  = isHigh ? "#059669" : isMed ? "#D97706" : "#94A3B8";
                        const confBg     = isHigh ? "#ECFDF5" : isMed ? "#FFFBEB" : "#F8FAFC";
                        const confBorder = isHigh ? "#A7F3D0" : isMed ? "#FDE68A" : "#E2E8F0";
                        const samples = rows.slice(0, 2).map(r => r[det.header]).filter(Boolean);
                        return (
                          <tr key={det.header} style={{ borderBottom: i < importingDetections.length - 1 ? "1px solid #F1F5F9" : "none" }}>
                            <td style={{ padding: "9px 14px", verticalAlign: "top" }}>
                              <p style={{ fontSize: 13, fontWeight: 600, color: "#0F172A", margin: 0 }}>{det.header}</p>
                              {samples.length > 0 && (
                                <p style={{ fontSize: 11, color: "#94A3B8", margin: "2px 0 0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 160 }}>
                                  {samples.join(" · ")}
                                </p>
                              )}
                            </td>
                            <td style={{ padding: "7px 14px", verticalAlign: "middle" }}>
                              <select value={det.detectedField} onChange={e => updateDetection(det.header, e.target.value)}
                                style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: "5px 8px", fontSize: 13, color: "#0F172A", outline: "none", background: "white", width: "100%", cursor: "pointer" }}>
                                {CHIPSEN_FIELDS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                              </select>
                            </td>
                            <td style={{ padding: "9px 14px", verticalAlign: "middle" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: confColor, background: confBg, padding: "2px 7px", borderRadius: 99, border: `1px solid ${confBorder}`, whiteSpace: "nowrap" }}>
                                  {det.confidence}%
                                </span>
                                <span style={{ fontSize: 11, color: "#94A3B8" }}>{det.reason}</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {/* ── Section B: Ignored ── */}
              {ignoredDetections.length > 0 && (
                <div style={{ border: "1px solid #E2E8F0", borderRadius: 12, overflow: "hidden", marginBottom: 12 }}>
                  {/* Collapsible header */}
                  <button
                    onClick={() => setShowIgnored(v => !v)}
                    style={{ width: "100%", background: "#F8FAFC", border: "none", padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                      </svg>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        Ignored — {ignoredDetections.length} field{ignoredDetections.length !== 1 ? "s" : ""} not used by Chipsen
                      </span>
                    </div>
                    <span style={{ fontSize: 12, color: "#10B981", fontWeight: 600 }}>
                      {showIgnored ? "Hide ▲" : "Show ▼"}
                    </span>
                  </button>

                  {showIgnored && (
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <tbody>
                        {ignoredDetections.map((det, i) => {
                          const samples = rows.slice(0, 2).map(r => r[det.header]).filter(Boolean);
                          return (
                            <tr key={det.header} style={{ borderTop: "1px solid #F1F5F9", opacity: 0.7 }}>
                              <td style={{ padding: "9px 14px", width: "30%", verticalAlign: "top" }}>
                                <p style={{ fontSize: 13, fontWeight: 600, color: "#475569", margin: 0 }}>{det.header}</p>
                                {samples.length > 0 && (
                                  <p style={{ fontSize: 11, color: "#CBD5E1", margin: "2px 0 0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 160 }}>
                                    {samples.join(" · ")}
                                  </p>
                                )}
                              </td>
                              <td style={{ padding: "7px 14px", width: "26%", verticalAlign: "middle" }}>
                                <select value={det.detectedField} onChange={e => updateDetection(det.header, e.target.value)}
                                  style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: "5px 8px", fontSize: 13, color: "#94A3B8", outline: "none", background: "white", width: "100%", cursor: "pointer" }}>
                                  {CHIPSEN_FIELDS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                                </select>
                              </td>
                              <td style={{ padding: "9px 14px", verticalAlign: "middle" }}>
                                <span style={{ fontSize: 11, color: "#CBD5E1" }}>{getSkipReason(det.header)}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* Warning if no name column */}
              {!hasNameMapped && (
                <div style={{ marginBottom: 12, padding: "10px 14px", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8 }}>
                  <p style={{ fontSize: 12, color: "#92400E", margin: 0 }}>
                    No name column detected. Map <strong>Full Name</strong>, <strong>First Name</strong>, or <strong>Last Name</strong> using the dropdowns — leads without a name will be skipped.
                  </p>
                </div>
              )}

              {error && <p style={{ fontSize: 13, color: "#EF4444", marginBottom: 12 }}>{error}</p>}

              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setStep(1)} style={{ flex: 1, padding: "10px 0", borderRadius: 12, border: "1px solid #E2E8F0", background: "white", fontSize: 14, fontWeight: 600, color: "#475569", cursor: "pointer" }}>
                  Back
                </button>
                <button
                  onClick={() => { setError(null); setStep(3); }}
                  style={{ flex: 2, padding: "10px 0", borderRadius: 12, background: "#10B981", border: "none", fontSize: 14, fontWeight: 700, color: "white", cursor: "pointer" }}
                >
                  Preview Import →
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 3: Preview & Import ── */}
          {step === 3 && (
            <div>
              {importSummary ? (
                <div>
                  {/* Success header */}
                  <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", background: "#F0FDF9", border: "1px solid #A7F3D0", borderRadius: 12, marginBottom: 20 }}>
                    <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#D1FAE5", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <svg style={{ width: 22, height: 22, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <div>
                      <p style={{ fontSize: 16, fontWeight: 700, color: "#059669", margin: 0 }}>
                        {importSummary.imported} lead{importSummary.imported !== 1 ? "s" : ""} imported successfully
                      </p>
                      <p style={{ fontSize: 12, color: "#10B981", margin: "3px 0 0" }}>
                        {importSummary.autoMapped} field{importSummary.autoMapped !== 1 ? "s" : ""} mapped automatically
                        {importSummary.manualMapped > 0 ? ` · ${importSummary.manualMapped} adjusted manually` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Data quality summary */}
                  <div style={{ border: "1px solid #E2E8F0", borderRadius: 12, overflow: "hidden", marginBottom: 20 }}>
                    <div style={{ padding: "10px 16px", background: "#F8FAFC", borderBottom: "1px solid #E2E8F0" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", margin: 0 }}>Data Quality</p>
                    </div>
                    <div style={{ padding: "4px 0" }}>
                      {[
                        { label: "Contacts imported", value: importSummary.imported, good: true },
                        { label: "Fields mapped automatically", value: importSummary.autoMapped, good: true },
                        importSummary.missingEmail > 0 && { label: "No email address", value: importSummary.missingEmail, good: false },
                        importSummary.missingPhone > 0 && { label: "No phone number", value: importSummary.missingPhone, good: false },
                      ].filter(Boolean).map((item, i) => {
                        if (!item) return null;
                        const row = item as { label: string; value: number; good: boolean };
                        return (
                          <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 16px", borderBottom: i < 3 ? "1px solid #F8FAFC" : "none" }}>
                            <span style={{ fontSize: 13, color: "#475569" }}>{row.label}</span>
                            <span style={{ fontSize: 13, fontWeight: 700, color: row.good ? "#059669" : "#D97706" }}>
                              {row.value}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <p style={{ fontSize: 12, color: "#94A3B8", marginBottom: 16, lineHeight: 1.6 }}>
                    As you talk with clients, Chipsen will suggest capturing details like buying timeline or financing whenever they become relevant.
                  </p>

                  <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={onClose} style={{ flex: 1, padding: "10px 0", borderRadius: 12, border: "1px solid #E2E8F0", background: "white", fontSize: 14, fontWeight: 600, color: "#475569", cursor: "pointer" }}>
                      Close
                    </button>
                    <button onClick={onClose} style={{ flex: 2, padding: "10px 0", borderRadius: 12, background: "#10B981", border: "none", fontSize: 14, fontWeight: 700, color: "white", cursor: "pointer" }}>
                      View Imported Leads →
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: 12 }}>
                    <p style={{ fontSize: 13, color: "#64748B", margin: 0 }}>
                      Preview of first {Math.min(5, validCount)} rows —{" "}
                      <strong style={{ color: "#0F172A" }}>{validCount} lead{validCount !== 1 ? "s" : ""}</strong> will be imported
                    </p>
                  </div>

                  {validCount === 0 ? (
                    <div style={{ padding: "16px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 10, marginBottom: 12 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, color: "#DC2626", margin: "0 0 4px" }}>No valid leads to import</p>
                      <p style={{ fontSize: 12, color: "#DC2626", margin: 0 }}>
                        Go back and map <strong>First Name</strong>, <strong>Last Name</strong>, or <strong>Full Name</strong> — leads without a name are skipped.
                      </p>
                    </div>
                  ) : (
                    <div style={{ border: "1px solid #E2E8F0", borderRadius: 12, overflow: "auto", maxHeight: 260, marginBottom: 8 }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                        <thead>
                          <tr style={{ background: "#F8FAFC" }}>
                            {previewFields.map(f => (
                              <th key={f.value} style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, color: "#64748B", borderBottom: "1px solid #E2E8F0", whiteSpace: "nowrap", textTransform: "uppercase", fontSize: 10, letterSpacing: "0.06em" }}>
                                {f.label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {previewRows.map((row, i) => (
                            <tr key={i} style={{ borderBottom: i < previewRows.length - 1 ? "1px solid #F1F5F9" : "none" }}>
                              {previewFields.map(f => (
                                <td key={f.value} style={{ padding: "8px 12px", color: "#0F172A", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {row[f.value] || <span style={{ color: "#CBD5E1" }}>—</span>}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {validCount > 5 && (
                    <p style={{ fontSize: 12, color: "#94A3B8", marginBottom: 12 }}>
                      + {validCount - 5} more row{validCount - 5 !== 1 ? "s" : ""} not shown
                    </p>
                  )}
                  {error && <p style={{ fontSize: 13, color: "#EF4444", marginTop: 8 }}>{error}</p>}

                  <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                    <button onClick={() => setStep(2)} disabled={importing} style={{ flex: 1, padding: "10px 0", borderRadius: 12, border: "1px solid #E2E8F0", background: "white", fontSize: 14, fontWeight: 600, color: "#475569", cursor: importing ? "not-allowed" : "pointer", opacity: importing ? 0.5 : 1 }}>
                      Back
                    </button>
                    <button
                      onClick={handleImport}
                      disabled={importing || validCount === 0}
                      style={{ flex: 2, padding: "10px 0", borderRadius: 12, background: validCount === 0 ? "#E2E8F0" : "#10B981", border: "none", fontSize: 14, fontWeight: 700, color: validCount === 0 ? "#94A3B8" : "white", cursor: importing || validCount === 0 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                    >
                      {importing ? (
                        <>
                          <svg style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                          </svg>
                          Importing...
                        </>
                      ) : `Import ${validCount} Lead${validCount !== 1 ? "s" : ""}`}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
