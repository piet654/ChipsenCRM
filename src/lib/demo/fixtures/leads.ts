import { demoId } from "../ids";
import { pick, pickWeighted, intBetween, floatBetween, chance, daysAgoISO, daysAgoDateOnly } from "../rng";
import { DEMO_TEAMMATES, DEMO_AGENT } from "./agents";
import type { Lead } from "@/types";

const FIRST_NAMES = [
  "Emma", "Liam", "Olivia", "Noah", "Ava", "Sean", "Aoife", "James", "Grace", "Conor",
  "Sarah", "Michael", "Niamh", "Daniel", "Chloe", "Ryan", "Ella", "Jack", "Sophie", "David",
  "Laura", "Mark", "Ciara", "Adam", "Hannah", "Kevin", "Roisin", "Paul", "Amy", "Eoin",
  "Freya", "Tom", "Isabella", "Luca", "Maria", "Peter",
];
const LAST_NAMES = [
  "Byrne", "Murphy", "Kelly", "O'Sullivan", "Walsh", "Smith", "Ryan", "O'Brien", "Kennedy",
  "Doyle", "McCarthy", "Gallagher", "Reilly", "Fitzgerald", "de Vries", "Bakker", "Jansen",
  "Visser", "Mulder", "Costa", "Novak", "Hendrickx", "Lindqvist", "Ferreira", "Cohen",
];

const AREAS = [
  "Dublin 4 (Ballsbridge)", "Dublin 6 (Rathmines)", "Dublin 8 (Portobello)",
  "Dun Laoghaire", "Blackrock", "Sandyford", "Malahide", "Howth",
  "Amsterdam Zuid", "Amsterdam Oud-West", "Utrecht Centrum", "Rotterdam Kralingen",
  "Cork City Centre", "Galway West", "Kilkenny", "Wicklow Town",
];

const PROPERTY_TYPES = ["Apartment", "House", "Townhouse", "Duplex", "Penthouse"];

const PROPERTY_NAMES = [
  "3-bed semi on Marlborough Road", "2-bed apartment, The Waterside", "4-bed detached, Elm Grove",
  "Canal-facing duplex, Portobello Harbour", "New-build townhouse, Cherrywood",
  "Period house, Monkstown Road", "2-bed apartment, Grand Canal Dock", "Penthouse, Dawson Street",
  "3-bed semi, Blackrock Village", "Renovated cottage, Howth Village", "Family home, Malahide Road",
  "Canal apartment, Amsterdam Zuid", "New development, Utrecht Overvecht", "Loft, Rotterdam Kralingen",
  "3-bed bungalow, Salthill", "Georgian townhouse, Kilkenny", "5-bed detached, Wicklow Hills",
  "2-bed starter home, Sandyford", "Riverside apartment, Cork Docklands", "1-bed studio, Dublin 2",
];

const MOTIVATIONS = [
  "Relocating for a new job starting in 6 weeks", "Growing family, need an extra bedroom",
  "Downsizing after kids moved out", "First-time buyer, tired of renting",
  "Selling current home, need to buy quickly to avoid a chain break",
  "Investment property for rental income", "Moving closer to elderly parents",
  "Recently divorced, looking for a fresh start", "Relocating from abroad for work",
  "Wants a garden for a new dog", "Upsizing — outgrew current apartment",
  "Just browsing for now, no firm timeline",
];

const TIMELINES = ["Under 30 days", "1-3 months", "3-6 months", "6+ months", "Not specified"];
const FINANCING = ["Cash buyer", "Mortgage pre-approved", "Working with a lender", "Not started", "Not specified"];
const SOURCES = ["Website enquiry", "Daft.ie", "Referral", "Walk-in", "Facebook Ad", "Instagram", "Open viewing", "Phone enquiry"];
const CONTACT_METHODS = ["Phone", "Email", "WhatsApp"];
const STATUSES: Lead["status"][] = ["new", "contacted", "appointment booked", "won", "lost"];

const NEXT_ACTIONS: Record<string, string[]> = {
  new: ["Call to qualify budget and timeline", "Send a welcome email with matching listings", "Confirm contact details and book an intro call"],
  contacted: ["Follow up on the properties sent last week", "Schedule a viewing for the shortlisted homes", "Check in on financing progress"],
  "appointment booked": ["Confirm the viewing time and send directions", "Prepare comparable listings for the viewing", "Follow up within 24h of the viewing"],
  won: ["Send thank-you note and closing checklist", "Introduce them to the conveyancing solicitor"],
  lost: ["Log the reason and keep on a 90-day nurture list", "Check back in next quarter"],
};

const LOST_REASONS = ["Went with another agency", "Bought privately", "Put the search on hold", "Budget no longer matched the market", "Chose a different area"];

function buildSummary(name: string, status: Lead["status"], motivation: string, budget: number, area: string, timeline: string): string {
  const firstName = name.split(" ")[0];
  if (status === "won") return `${firstName} closed on a property in ${area} after a smooth process. Budget and timeline aligned well from the start.`;
  if (status === "lost") return `${firstName} is no longer actively looking. ${motivation}.`;
  if (status === "appointment booked") return `${firstName} has a viewing booked and remains engaged. Budget of €${budget.toLocaleString("en-IE")} fits ${area} well — timeline is ${timeline.toLowerCase()}.`;
  if (status === "contacted") return `${firstName} has been contacted and is warming up. ${motivation}. Watching for financing confirmation.`;
  return `${firstName} is a new enquiry interested in ${area}. ${motivation}. Not yet contacted.`;
}

function buildReasoning(motivationScore: number, timelineScore: number, financingScore: number, budgetScore: number, engagementScore: number): string {
  const parts = [
    `Motivation ${motivationScore.toFixed(1)}/10`,
    `Timeline ${timelineScore.toFixed(1)}/10`,
    `Financing ${financingScore.toFixed(1)}/10`,
    `Budget ${budgetScore.toFixed(1)}/10`,
    `Engagement ${engagementScore.toFixed(1)}/10`,
  ];
  return `Scored on: ${parts.join(", ")}. Weighted average reflects available signals — missing fields were treated as unknown, not negative.`;
}

function temperatureFromScore(score: number): string {
  if (score >= 8.5) return "Priority Lead";
  if (score >= 7) return "Hot Lead";
  if (score >= 5) return "Warm Lead";
  return "Cold Lead";
}
function shortTemp(score: number): string {
  if (score >= 7) return "Hot";
  if (score >= 5) return "Warm";
  return "Cold";
}

function buildLead(n: number): Lead {
  const firstName = pick(FIRST_NAMES);
  const lastName = pick(LAST_NAMES);
  const name = `${firstName} ${lastName}`;
  const status = pickWeighted<Lead["status"]>([
    ["new", 9], ["contacted", 8], ["appointment booked", 6], ["won", 7], ["lost", 6],
  ]);
  const area = pick(AREAS);
  const propertyType = pick(PROPERTY_TYPES);
  const property = pick(PROPERTY_NAMES);
  const motivation = pick(MOTIVATIONS);
  const timeline = status === "won" ? "Under 30 days" : pick(TIMELINES);
  const financing = pick(FINANCING);
  const source = pick(SOURCES);
  const budget = intBetween(28, 145) * 10000;
  const createdDaysAgo = status === "won" || status === "lost" ? intBetween(20, 200) : intBetween(0, 90);

  // Score correlates loosely with status so the pipeline feels coherent
  const baseByStatus: Record<string, [number, number]> = {
    new: [3, 7], contacted: [4, 8], "appointment booked": [6, 9.5], won: [6, 10], lost: [1, 5],
  };
  const [lo, hi] = baseByStatus[status];
  const leadScore = floatBetween(lo, hi, 1);

  const motivationScore = floatBetween(Math.max(0, leadScore - 2), Math.min(10, leadScore + 2));
  const timelineScore = floatBetween(Math.max(0, leadScore - 2.5), Math.min(10, leadScore + 1.5));
  const financingScore = financing === "Not specified" ? 0 : floatBetween(Math.max(0, leadScore - 3), Math.min(10, leadScore + 2));
  const budgetScore = floatBetween(Math.max(0, leadScore - 1.5), Math.min(10, leadScore + 1.5));
  const engagementScore = floatBetween(Math.max(1, leadScore - 2), Math.min(10, leadScore + 2));

  const confidence = financing === "Not specified" || timeline === "Not specified" ? "Medium" : "High";
  const missingFields = [
    financing === "Not specified" ? "Financing" : null,
    timeline === "Not specified" ? "Timeline" : null,
  ].filter(Boolean) as string[];

  const agent = chance(0.55) ? DEMO_AGENT.name : pick(DEMO_TEAMMATES).name;

  return {
    id: demoId("lead", n),
    name,
    phone: `+353 8${intBetween(3, 9)} 555 ${String(intBetween(1000, 9999))}`,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(/[^a-z]/g, "")}@example.com`,
    property,
    property_type: propertyType,
    preferred_area: area,
    bedrooms: intBetween(1, 5),
    bathrooms: intBetween(1, 3),
    budget: String(budget),
    timeline,
    financing,
    motivation,
    status,
    agent,
    lead_source: source,
    lead_score: Math.round(leadScore * 10) / 10,
    lead_temperature: temperatureFromScore(leadScore),
    temperature: shortTemp(leadScore),
    conversion_probability: Math.round(leadScore * 9),
    follow_up_urgency: leadScore >= 7 ? "High" : leadScore >= 4.5 ? "Medium" : "Low",
    next_action: pick(NEXT_ACTIONS[status]),
    best_contact_method: pick(CONTACT_METHODS),
    ai_summary: buildSummary(name, status, motivation, budget, area, timeline),
    relationship_summary: buildSummary(name, status, motivation, budget, area, timeline),
    reasoning: buildReasoning(motivationScore, timelineScore, financingScore, budgetScore, engagementScore),
    risks: leadScore < 5 ? "Limited engagement so far — confirm this is still a live search before investing more time." : "None flagged.",
    score_reason: `Scored primarily on ${motivationScore >= timelineScore ? "motivation" : "timeline"} and engagement signals.`,
    follow_up_message: `Hi ${firstName}, following up on your interest in ${area} — I have a few properties I think would be a great fit for your budget and timeline. Would you be free for a quick call this week?\n\n${agent}`,
    whatsapp_follow_up: `Hi ${firstName} 👋 just checking in on your home search in ${area} — got a couple of new options that match what you're after. Free for a quick chat? — ${agent.split(" ")[0]}`,
    notes: status === "lost" ? `Lost reason: ${pick(LOST_REASONS)}.` : `${motivation}. Prefers contact via ${pick(CONTACT_METHODS).toLowerCase()}.`,
    last_contact_date: status === "new" ? null : daysAgoDateOnly(intBetween(0, 21)),
    lost_reason: status === "lost" ? pick(LOST_REASONS) : null,
    created_at: daysAgoISO(createdDaysAgo),
    updated_at: daysAgoISO(intBetween(0, Math.min(createdDaysAgo, 14))),
    company: chance(0.2) ? pick(["Acme Ltd", "Riverdale Consulting", "Northbridge Partners", null]) : null,
    job_title: chance(0.3) ? pick(["Software Engineer", "Marketing Manager", "Nurse", "Teacher", "Consultant", null]) : null,
    confidence,
    missing_fields: missingFields.length ? missingFields : null,
    analysis_hash: `demo-${n}`,
    analysis_version: "2026-07",
    last_analyzed_at: daysAgoISO(intBetween(0, 3)),
  };
}

export const DEMO_LEADS: Lead[] = Array.from({ length: 38 }, (_, i) => buildLead(i + 1));
