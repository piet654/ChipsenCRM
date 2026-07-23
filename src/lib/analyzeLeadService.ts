/**
 * analyzeLeadService — the single analysis pipeline for all lead scoring.
 *
 * Every entry point (new lead, manual rescore, bulk rescore, appointment completion)
 * calls this function. Same prompt, same context, same model, same temperature.
 *
 * GPT only scores each dimension (0-10, one decimal).
 * The backend owns the final score calculation via computeWeightedScore.
 * temperature: 0 for determinism — repeated analysis of unchanged data returns the same score.
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { getOpenAIClient } from "@/lib/openai";
import { computeWeightedScore } from "@/lib/leadScoring";
import { trackLeadActivity } from "@/lib/trackLeadActivity";

// Human-readable version — update this when the scoring prompt changes.
// Format: YYYY-MM so you can say "scored with the July 2026 model."
export const ANALYSIS_VERSION = "2026-07";

export interface LeadAnalysisResult {
  leadScore: number | null;
  confidence: string;
  temperature: string;
  conversionProbability: number | null;
  summary: string;
  nextAction: string;
  followUpUrgency: string;
  reasoning: string;
  missingFields: string[];
  skipped?: boolean;
  error?: string;
}

// ── Context hash — skip AI if nothing changed ─────────────────────────────────
function buildAnalysisHash(lead: Record<string, unknown>, appointments: unknown[]): string {
  const key = JSON.stringify({
    v: ANALYSIS_VERSION,
    notes:       lead.notes ?? "",
    budget:      lead.budget ?? "",
    timeline:    lead.timeline ?? "",
    financing:   lead.financing ?? "",
    motivation:  lead.motivation ?? "",
    property:    lead.property ?? "",
    status:      lead.status ?? "",
    hasPhone:    !!lead.phone,
    hasEmail:    !!lead.email,
    apptCount:   appointments?.length ?? 0,
    lastAppt:    (appointments as any[])?.[0]?.scheduled_at ?? null,
    // TODO: once Gmail/WhatsApp are fully integrated, add communication signals here:
    //   last_meaningful_interaction_at — so email replies/opens trigger re-analysis
    //   communication_count            — total messages exchanged
    //   last_message_direction         — "inbound" or "outbound"
    // The relationship is the source of truth; communication is part of the relationship.
  });
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(31, h) + key.charCodeAt(i) | 0;
  }
  return (h >>> 0).toString(16);
}

// ── System prompt — single authoritative definition of lead scoring ────────────
const SYSTEM_PROMPT = `You are an experienced real estate sales manager evaluating lead quality.

CORE RULE: Score only what you can actually see. Never reduce a score because information is absent. Missing information is Unknown — not negative. Do not invent or assume facts.

Score each dimension with ONE DECIMAL PLACE (e.g. 7.5, 8.2). Use null if the dimension cannot be assessed from the available data.

DIMENSIONS:

1. motivation_score — how specific and urgent the stated reason for buying is.
   9-10 = clear, time-bound reason (relocating for job, family growing, recently sold, moving deadline).
   6-8 = some reason stated but vague or not time-bound.
   3-5 = loosely interested, no clear reason.
   0-2 = "just looking" or explicitly no motivation.
   null = no motivation information available.

2. timeline_score — how soon they intend to act.
   9-10 = under 30 days. 7-8 = 1-3 months. 4-6 = 3-6 months. 1-3 = 6+ months.
   null = no timeline information available.

3. financing_score — readiness to make an offer.
   10 = cash buyer. 8-9 = mortgage pre-approved. 5-7 = working with a lender. 2-4 = not started.
   null = no financing information available.

4. budget_score — how realistic and specific the stated budget is.
   A clear, workable budget scores well regardless of size.
   null = no budget stated.

5. engagement_score — ALWAYS score this one. Never null.
   Based on: contact info completeness (phone + email = higher), quality of notes, appointment history.
   Completed viewings are a strong positive signal.

The overall score is calculated by the backend — do not include it in your response.

CONFIDENCE:
- "High" = 4-5 dimensions scored
- "Medium" = 2-3 dimensions scored
- "Low" = 0-1 dimensions scored (engagement only)

MISSING INFORMATION: List fields that were absent and would meaningfully help: "Timeline", "Financing", "Motivation", "Budget", "Property interest".

TEMPERATURE:
Cold Lead — weak signals or very low engagement.
Warm Lead — some positive signals but key information missing.
Hot Lead — strong signals across most available dimensions.
Priority Lead — high confidence, strong across all evaluated dimensions.

Return ONLY valid JSON:
{
  "motivation_score": 8.5,
  "timeline_score": null,
  "financing_score": null,
  "budget_score": 7.0,
  "engagement_score": 7.5,
  "confidence": "Medium",
  "missing_information": ["Timeline", "Financing"],
  "lead_temperature": "Warm Lead",
  "conversion_probability": 65,
  "follow_up_urgency": "Medium",
  "next_action": "Call to understand their timeline and financing situation.",
  "summary": "Lead shows strong engagement and a realistic budget. Timeline and financing are unknown — treated as unknown, not negative.",
  "score_reason": "Scored on motivation, budget, and engagement. Timeline and financing were not provided."
}`;

// ── Main service ──────────────────────────────────────────────────────────────
export async function analyzeLeadService(
  supabase: SupabaseClient,
  leadId: string,
  userId?: string,
  options: { force?: boolean } = {}
): Promise<LeadAnalysisResult> {

  // Fetch full relationship context — same data regardless of entry point
  const [{ data: lead }, { data: appointments }] = await Promise.all([
    supabase.from("leads").select("*").eq("id", leadId).single(),
    supabase.from("appointments")
      .select("*")
      .eq("lead_id", leadId)
      .order("scheduled_at", { ascending: false }),
  ]);

  if (!lead) {
    return {
      error: "Lead not found", leadScore: null, confidence: "Low",
      temperature: "Cold Lead", conversionProbability: null,
      summary: "", nextAction: "", followUpUrgency: "", reasoning: "", missingFields: [],
    };
  }

  // Skip AI call if the relationship data hasn't changed since last analysis
  const hash = buildAnalysisHash(lead as Record<string, unknown>, appointments ?? []);
  if (!options.force && lead.analysis_hash === hash && lead.lead_score != null) {
    return {
      skipped: true,
      leadScore: lead.lead_score,
      confidence: lead.confidence ?? "Low",
      temperature: lead.temperature ?? "",
      conversionProbability: lead.conversion_probability,
      summary: lead.ai_summary ?? "",
      nextAction: lead.next_action ?? "",
      followUpUrgency: lead.follow_up_urgency ?? "",
      reasoning: lead.reasoning ?? "",
      missingFields: Array.isArray(lead.missing_fields) ? lead.missing_fields : [],
    };
  }

  const appointmentSummary = appointments?.length
    ? appointments
        .map(a => {
          const when = new Date(a.scheduled_at).toLocaleString("en-IE", {
            day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
          });
          return `- ${a.title} on ${when} (status: ${a.status})`;
        })
        .join("\n")
    : "No appointments scheduled.";

  // temperature: 0 — deterministic scoring, same input → same output
  let aiData: Record<string, unknown>;
  try {
    const client = getOpenAIClient();
    if (!client) throw new Error("OpenAI is not configured");
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Lead Information

Name: ${lead.name}
Phone: ${lead.phone || ""}
Email: ${lead.email || ""}
Status: ${lead.status}
Property of interest: ${lead.property || ""}
Budget: ${lead.budget || ""}
Timeline: ${lead.timeline || ""}
Financing: ${lead.financing || ""}
Motivation: ${lead.motivation || ""}
Notes: ${lead.notes || ""}
Assigned Agent: ${lead.agent || ""}

Appointment History:
${appointmentSummary}

Evaluate this lead. Score only what you can see. Treat blank fields as Unknown, not negative.`,
        },
      ],
    });
    aiData = JSON.parse(completion.choices[0].message.content ?? "{}");
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`[analyzeLeadService] AI call failed for lead ${leadId}:`, message);
    return {
      error: `AI call failed: ${message}`, leadScore: null, confidence: "Low",
      temperature: "Cold Lead", conversionProbability: null,
      summary: "", nextAction: "", followUpUrgency: "", reasoning: "", missingFields: [],
    };
  }

  // Backend calculates the final score — GPT only scores each dimension
  const { leadScore, breakdown } = computeWeightedScore(
    aiData as Parameters<typeof computeWeightedScore>[0]
  );

  const missingFields = Array.isArray(aiData.missing_information)
    ? (aiData.missing_information as string[]).filter(s => typeof s === "string")
    : [];

  const confidence: string =
    (aiData.confidence as string) ??
    (missingFields.length === 0 ? "High" : missingFields.length <= 2 ? "Medium" : "Low");

  const rawConvProb = aiData.conversion_probability;
  const conversionProbability: number | null =
    typeof rawConvProb === "number" ? Math.round(rawConvProb)
    : typeof rawConvProb === "string" ? (parseInt((rawConvProb as string).replace("%", ""), 10) || null)
    : null;

  const temperature = (aiData.lead_temperature as string) ?? "";
  const reasoning = `${(aiData.score_reason as string) ?? ""}\n\n${breakdown}`;

  // Save core fields first — columns guaranteed to exist
  const { error: coreError } = await supabase
    .from("leads")
    .update({
      ai_summary:          aiData.summary,
      lead_score:          leadScore,
      next_action:         aiData.next_action,
      temperature,
      conversion_probability: conversionProbability,
      follow_up_urgency:   aiData.follow_up_urgency,
      reasoning,
      analysis_hash:       hash,
      analysis_version:    ANALYSIS_VERSION,
      last_analyzed_at:    new Date().toISOString(),
    })
    .eq("id", leadId);

  if (coreError) {
    console.error(`[analyzeLeadService] Core save failed for lead ${leadId}:`, coreError.message);
  }

  // Extended fields — requires confidence/missing_fields migration
  await supabase
    .from("leads")
    .update({
      confidence,
      missing_fields: missingFields.length > 0 ? missingFields : null,
    })
    .eq("id", leadId)
    .then(({ error }) => {
      if (error) {
        console.error(`[analyzeLeadService] Extended save failed for lead ${leadId}:`, error.message);
      }
    });

  if (userId) {
    await trackLeadActivity(
      supabase, leadId, userId, "summary_refreshed",
      "AI analysis refreshed",
      `Score: ${leadScore}/10 · ${confidence} confidence · ${temperature}`
    );
  }

  return {
    leadScore, confidence, temperature, conversionProbability,
    summary:         (aiData.summary as string) ?? "",
    nextAction:      (aiData.next_action as string) ?? "",
    followUpUrgency: (aiData.follow_up_urgency as string) ?? "",
    reasoning,
    missingFields,
  };
}
