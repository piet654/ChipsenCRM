import { SupabaseClient } from "@supabase/supabase-js";

export type SignalType =
  | "no_followup_after_viewing"
  | "new_lead_no_contact"
  | "going_cold"
  | "appointment_soon"
  | "high_score_stalled"
  | "incomplete_profile";

export type ActionType = "send_email" | "call" | "review_draft" | "schedule" | "update_status";

interface FocusRule {
  signalType: SignalType;
  evaluate: (lead: any, appointments: any[]) => { match: boolean; priority: number; expiresHours: number } | null;
  title: (lead: any) => string;
  explanation: (lead: any, appointments: any[]) => string;
  whyThisMatters: string;
  whyNow: (lead: any, appointments: any[]) => string;
  framing: string;
  bestDoneBy: string;
  basedOn: (lead: any, appointments: any[]) => string;
  actionLabel: string | ((lead: any) => string);
  intent: ActionType;
  estimatedMinutes: number;
}

const RULES: FocusRule[] = [
  {
    signalType: "no_followup_after_viewing",
    evaluate: (lead, appointments) => {
      const completed = appointments.find(a =>
        a.status === "completed" &&
        (a.title ?? "").toLowerCase().includes("viewing") &&
        new Date(a.scheduled_at) > new Date(Date.now() - 48 * 3600000)
      );
      if (!completed) return null;
      if (lead.follow_up_message && new Date(lead.updated_at) > new Date(completed.scheduled_at)) return null;
      return { match: true, priority: 1, expiresHours: 24 };
    },
    title: (lead) => `Follow up with ${lead.name}`,
    explanation: (_lead, appointments) => {
      const appt = appointments.find(a => a.status === "completed" && (a.title ?? "").toLowerCase().includes("viewing"));
      const hoursAgo = appt ? Math.round((Date.now() - new Date(appt.scheduled_at).getTime()) / 3600000) : 24;
      return `The viewing was ${hoursAgo < 24 ? `${hoursAgo} hours ago` : "yesterday"}. A follow-up hasn't been sent yet.`;
    },
    whyThisMatters: "Buyers often make decisions shortly after a viewing. A timely follow-up keeps momentum, answers unanswered questions, and reduces the chance of interest fading before the next conversation.",
    whyNow: (_lead, appointments) => { const a = appointments.find(x => x.status === "completed" && (x.title ?? "").toLowerCase().includes("viewing")); const h = a ? Math.round((Date.now() - new Date(a.scheduled_at).getTime()) / 3600000) : 20; return `Following up while the property is still fresh in the buyer's mind often helps keep the conversation moving.`; },
    framing: "Suggested next step",
    bestDoneBy: "Today",
    basedOn: (_lead, appointments) => { const a = appointments.find(x => x.status === "completed" && (x.title ?? "").toLowerCase().includes("viewing")); return a ? `Based on the viewing completed ${Math.round((Date.now() - new Date(a.scheduled_at).getTime()) / 3600000)} hours ago` : "Based on the viewing completed recently"; },
    actionLabel: "Review follow-up email",
    intent: "review_draft",
    estimatedMinutes: 3,
  },
  {
    signalType: "new_lead_no_contact",
    evaluate: (lead) => {
      if (lead.status !== "new") return null;
      const ageHours = (Date.now() - new Date(lead.created_at).getTime()) / 3600000;
      if (ageHours < 24 || ageHours > 96) return null;
      return { match: true, priority: 1, expiresHours: 48 };
    },
    title: (lead) => `Get in touch with ${lead.name}`,
    explanation: (lead) => {
      const hours = Math.round((Date.now() - new Date(lead.created_at).getTime()) / 3600000);
      return `${lead.name} was added ${hours} hours ago. There's no recorded first contact yet.`;
    },
    whyThisMatters: "Getting in touch early sets the tone for the whole relationship. New leads who hear from you quickly tend to be more engaged and more willing to share what they're really looking for.",
    whyNow: () => `New leads tend to be most receptive in the first couple of days. Getting in touch now keeps the conversation natural.`,
    framing: "Suggested next step",
    bestDoneBy: "Today",
    basedOn: (lead) => `Based on ${lead.name}'s lead profile and time since creation`,
    actionLabel: "Send introductory message",
    intent: "send_email",
    estimatedMinutes: 5,
  },
  {
    signalType: "going_cold",
    evaluate: (lead) => {
      if (["won", "lost"].includes(lead.status)) return null;
      const refDate = lead.last_contact_date ? new Date(lead.last_contact_date) : new Date(lead.created_at);
      const daysSince = (Date.now() - refDate.getTime()) / 86400000;
      if (daysSince < 10) return null;
      return { match: true, priority: daysSince > 14 ? 1 : 2, expiresHours: 48 };
    },
    title: (lead) => `Check in with ${lead.name}`,
    explanation: (lead) => {
      const refDate = lead.last_contact_date ? new Date(lead.last_contact_date) : new Date(lead.created_at);
      const days = Math.round((Date.now() - refDate.getTime()) / 86400000);
      return `This conversation hasn't been active for ${days} days.`;
    },
    whyThisMatters: "Staying in touch — even briefly — keeps the relationship alive. Leads who feel forgotten tend to quietly move on, often without saying why.",
    whyNow: () => `A brief check-in can often re-open a conversation that feels like it's drifting. It doesn't need to be elaborate.`,
    framing: "Keep an eye on",
    bestDoneBy: "This week",
    basedOn: (lead) => `Based on ${lead.name}'s contact history and current status`,
    actionLabel: "Send a check-in",
    intent: "send_email",
    estimatedMinutes: 2,
  },
  {
    signalType: "appointment_soon",
    evaluate: (lead, appointments) => {
      const upcoming = appointments.find(a => {
        const t = new Date(a.scheduled_at).getTime();
        const now = Date.now();
        return a.status === "scheduled" && t > now && t < now + 24 * 3600000;
      });
      if (!upcoming) return null;
      return { match: true, priority: 1, expiresHours: 24 };
    },
    title: (lead) => `You have a viewing with ${lead.name} today`,
    explanation: (_lead, appointments) => {
      const appt = appointments.find(a => a.status === "scheduled" && new Date(a.scheduled_at).getTime() > Date.now());
      if (!appt) return "There's a viewing scheduled today.";
      const time = new Date(appt.scheduled_at).toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" });
      return `Viewing at ${time}. It's worth taking a few minutes to review the lead's background beforehand.`;
    },
    whyThisMatters: "Knowing the client's situation before you walk in — their budget, timeline, what they've said before — tends to make the conversation feel more personal. That matters more than most agents realise.",
    whyNow: (_lead, appointments) => { const a = appointments.find(x => x.status === "scheduled" && new Date(x.scheduled_at).getTime() > Date.now()); if (!a) return "Your appointment is coming up soon."; const h = Math.round((new Date(a.scheduled_at).getTime() - Date.now()) / 3600000); return h < 3 ? `Your appointment starts in ${h} hour${h === 1 ? "" : "s"}.` : `You have ${h} hours before the appointment — enough time to prepare well.`; },
    framing: "Worth checking",
    bestDoneBy: "Before the appointment",
    basedOn: (_lead, appointments) => { const a = appointments.find(x => x.status === "scheduled" && new Date(x.scheduled_at).getTime() > Date.now()); return a ? `Based on your calendar — appointment at ${new Date(a.scheduled_at).toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" })}` : "Based on your upcoming calendar"; },
    actionLabel: "Review lead profile",
    intent: "update_status",
    estimatedMinutes: 5,
  },
  {
    signalType: "high_score_stalled",
    evaluate: (lead) => {
      if (["won", "lost", "new"].includes(lead.status)) return null;
      if ((lead.lead_score ?? 0) < 7) return null;
      const refDate = lead.last_contact_date ? new Date(lead.last_contact_date) : new Date(lead.created_at);
      const daysSince = (Date.now() - refDate.getTime()) / 86400000;
      if (daysSince < 7) return null;
      return { match: true, priority: 1, expiresHours: 72 };
    },
    title: (lead) => lead.confidence === "Low"
      ? `${lead.name} looks promising — worth a closer look`
      : `${lead.name} is worth a call`,
    explanation: (lead) => {
      const refDate = lead.last_contact_date ? new Date(lead.last_contact_date) : new Date(lead.created_at);
      const days = Math.round((Date.now() - refDate.getTime()) / 86400000);
      if (lead.confidence === "Low") {
        return `${lead.name} scored well on the information available, but key details are missing. Getting a clearer picture first will help Chipsen make better recommendations before you reach out.`;
      }
      if (lead.confidence === "Medium") {
        return `${lead.name} is showing positive signals but hasn't been contacted in ${days} days. There are a few gaps in the profile worth filling before you call.`;
      }
      return `${lead.name} is showing strong buying signals but hasn't been contacted in ${days} days.`;
    },
    whyThisMatters: "Strong leads rarely stay in place for long. A quick call — even just to check in — often reactivates their interest and keeps you front of mind when they're ready to move.",
    whyNow: (lead) => {
      if (lead.confidence === "Low") {
        return `Based on limited information, this lead looks promising. Gathering a little more context first will help you have a more informed conversation.`;
      }
      const d = lead.last_contact_date ? Math.round((Date.now() - new Date(lead.last_contact_date).getTime()) / 86400000) : null;
      return d ? `${d} days without contact on a lead this engaged is worth acting on today.` : "Strong leads benefit most from consistent, early contact.";
    },
    framing: "Worth checking",
    bestDoneBy: "Today",
    basedOn: (lead) => `Based on ${lead.name}'s lead score of ${lead.lead_score}/10 and recent activity`,
    actionLabel: (lead) => lead.confidence === "Low" ? "Review their profile" : "Give them a call",
    intent: "call",
    estimatedMinutes: 10,
  },
];

// Add the incomplete profile rule to RULES
RULES.push({
  signalType: "incomplete_profile",
  evaluate: (lead) => {
    if (["won", "lost"].includes(lead.status)) return null;
    const missing = [];
    if (!lead.timeline) missing.push("timeline");
    if (!lead.financing) missing.push("financing");
    if (!lead.motivation) missing.push("motivation");
    if (missing.length < 2) return null; // only flag if 2+ fields missing
    // Only surface if lead has a score (been analyzed) — makes missing info actionable
    if (!lead.lead_score) return null;
    return { match: true, priority: 3, expiresHours: 72 };
  },
  title: (lead) => `Complete ${lead.name}'s profile`,
  explanation: (lead) => {
    const missing = [];
    if (!lead.timeline) missing.push("timeline");
    if (!lead.financing) missing.push("financing");
    if (!lead.motivation) missing.push("motivation");
    return `${missing.map(f => f.charAt(0).toUpperCase() + f.slice(1)).join(" and ")} ${missing.length === 1 ? "is" : "are"} missing. This limits the accuracy of AI recommendations.`;
  },
  whyThisMatters: "Complete profiles allow Chipsen to score leads more accurately and surface better recommendations. Missing timeline or financing information is the most common reason for low confidence scores.",
  whyNow: () => "Filling in one or two fields takes about two minutes and immediately improves the AI's ability to help.",
  framing: "Worth checking",
  bestDoneBy: "Whenever you have a moment",
  basedOn: (lead) => `Based on ${lead.name}'s current profile — confidence is limited by missing fields`,
  actionLabel: "Update profile",
  intent: "update_status",
  estimatedMinutes: 2,
});

export async function evaluateLeadFocus(supabase: SupabaseClient, userId: string, lead: any, appointments: any[]) {
  await supabase.from("focus_items").delete().eq("user_id", userId).eq("lead_id", lead.id)
    .or(`expires_at.lt.${new Date().toISOString()},resolved_at.not.is.null`);

  for (const rule of RULES) {
    const result = rule.evaluate(lead, appointments);
    if (!result?.match) continue;

    const { data: existing } = await supabase.from("focus_items").select("id")
      .eq("user_id", userId).eq("lead_id", lead.id).eq("signal_type", rule.signalType)
      .is("resolved_at", null).maybeSingle();

    if (existing) continue;

    await supabase.from("focus_items").insert({
      user_id: userId, lead_id: lead.id, signal_type: rule.signalType,
      title: rule.title(lead), explanation: rule.explanation(lead, appointments),
      why_this_matters: rule.whyThisMatters,
      why_now: rule.whyNow(lead, appointments),
      framing: rule.framing,
      best_done_by: rule.bestDoneBy,
      based_on: rule.basedOn(lead, appointments),
      action_label: typeof rule.actionLabel === "function" ? rule.actionLabel(lead) : rule.actionLabel,
      intent: rule.intent,
      priority: result.priority, estimated_minutes: rule.estimatedMinutes,
      expires_at: new Date(Date.now() + result.expiresHours * 3600000).toISOString(),
    });
  }
}

export async function refreshUserFocus(supabase: SupabaseClient, userId: string) {
  await supabase.from("focus_items").delete().eq("user_id", userId)
    .lt("expires_at", new Date().toISOString());

  const { data: leads } = await supabase.from("leads").select("*").not("status", "in", '("won","lost")');
  if (!leads?.length) return;

  const { data: appointments } = await supabase.from("appointments").select("*")
    .in("lead_id", leads.map((l: any) => l.id));

  for (const lead of leads) {
    await evaluateLeadFocus(supabase, userId, lead, (appointments ?? []).filter((a: any) => a.lead_id === lead.id));
  }

  // Enforce one item per lead — keep only the highest priority active item per lead
  const { data: allActive } = await supabase
    .from("focus_items")
    .select("id, lead_id, priority, created_at")
    .eq("user_id", userId)
    .is("resolved_at", null)
    .is("snoozed_until", null);

  if (!allActive?.length) return;

  // Group by lead, find the best (lowest priority number = most urgent), delete the rest
  const byLead = new Map<string, typeof allActive>();
  for (const item of allActive) {
    const existing = byLead.get(item.lead_id) ?? [];
    byLead.set(item.lead_id, [...existing, item]);
  }

  const toDelete: string[] = [];
  for (const [, items] of byLead) {
    if (items.length <= 1) continue;
    const sorted = [...items].sort((a, b) => a.priority - b.priority || new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    // Keep the first (highest priority), delete the rest
    toDelete.push(...sorted.slice(1).map(i => i.id));
  }

  if (toDelete.length) {
    await supabase.from("focus_items").delete().in("id", toDelete);
  }
}
