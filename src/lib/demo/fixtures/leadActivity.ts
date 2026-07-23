import { demoId } from "../ids";
import { chance, intBetween } from "../rng";
import { DEMO_USER_ID } from "../config";
import { DEMO_LEADS } from "./leads";
import type { LeadActivity, Lead } from "@/types";

const STATUS_LABELS: Record<string, string> = {
  new: "New", contacted: "Contacted", "appointment booked": "Appointment Booked", won: "Won", lost: "Lost",
};

function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function buildTimeline(lead: Lead, startN: number): { events: LeadActivity[]; nextN: number } {
  const events: LeadActivity[] = [];
  let n = startN;
  let cursor = lead.created_at;

  const push = (type: string, title: string, detail: string) => {
    events.push({
      id: demoId("activity", n++),
      lead_id: lead.id,
      user_id: DEMO_USER_ID,
      type,
      title,
      detail,
      created_at: cursor,
    });
  };

  push("created", "Lead created", `${lead.name} was added to the CRM via ${lead.lead_source ?? "manual entry"}.`);

  if (lead.status !== "new") {
    cursor = addDays(cursor, intBetween(1, 3));
    push("status_changed", "Status changed to Contacted", `Lead moved to Contacted.`);

    if (chance(0.7)) {
      cursor = addDays(cursor, intBetween(0, 2));
      push(chance(0.5) ? "email_sent" : "whatsapp_sent", chance(0.5) ? "Follow-up email sent" : "WhatsApp message sent", "Initial outreach sent to the lead.");
    }
  }

  if (chance(0.6)) {
    cursor = addDays(cursor, intBetween(0, 4));
    push("note_added", "Note added", (lead.notes ?? "Spoke with lead about requirements.").slice(0, 120));
  }

  if (lead.status === "appointment booked" || lead.status === "won") {
    cursor = addDays(cursor, intBetween(1, 5));
    push("status_changed", `Status changed to ${STATUS_LABELS["appointment booked"]}`, "Lead moved to Appointment Booked.");
    cursor = addDays(cursor, intBetween(1, 3));
    push("appointment", "Viewing scheduled", `Viewing booked for ${lead.property ?? "the property"}.`);
  }

  if (lead.status === "won") {
    cursor = addDays(cursor, intBetween(3, 14));
    push("status_changed", "Status changed to Won", `${lead.name} closed successfully.`);
    push("followup_generated", "Thank-you messages generated", "Email and WhatsApp drafts ready.");
  }

  if (lead.status === "lost") {
    cursor = addDays(cursor, intBetween(3, 20));
    push("status_changed", "Status changed to Lost", lead.lost_reason ?? "Lead marked as lost.");
  }

  push("summary_refreshed", "AI analysis refreshed", `Score: ${lead.lead_score ?? "—"}/10 · ${lead.confidence ?? "Medium"} confidence · ${lead.lead_temperature ?? ""}`);

  return { events, nextN: n };
}

function generate(): LeadActivity[] {
  let all: LeadActivity[] = [];
  let n = 1;
  for (const lead of DEMO_LEADS) {
    const { events, nextN } = buildTimeline(lead, n);
    all = all.concat(events);
    n = nextN;
  }
  return all;
}

export const DEMO_LEAD_ACTIVITY: LeadActivity[] = generate();

export function getDemoLeadActivity(leadId: string): LeadActivity[] {
  return DEMO_LEAD_ACTIVITY
    .filter((a) => a.lead_id === leadId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}
