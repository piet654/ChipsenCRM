import { demoId } from "../ids";
import { pick, intBetween, chance, daysAgoISO } from "../rng";
import { DEMO_USER_ID } from "../config";
import { DEMO_LEADS } from "./leads";
import type { Task } from "@/types";

const TASK_TEMPLATES: Record<Task["type"], string[]> = {
  call: ["Call to confirm budget", "Follow-up call re: financing", "Check in after viewing"],
  email: ["Send matching listings", "Send viewing confirmation", "Send thank-you note"],
  meeting: ["Property viewing", "Intro call", "Contract signing meeting"],
  admin: ["Update CRM notes", "File signed contract", "Prepare weekly pipeline report"],
  task: ["Prepare comparables", "Chase solicitor for update", "Draft follow-up message"],
};

const ADMIN_TASKS = [
  "Prepare weekly pipeline report", "Update property photos on listings site",
  "Reconcile commission statements", "Renew professional indemnity insurance",
  "Send newsletter to past clients",
];

function buildLeadTask(n: number, lead: (typeof DEMO_LEADS)[number]): Task {
  const type = pick(["call", "email", "meeting", "task"] as const);
  const overdue = chance(0.25);
  const dueOffset = overdue ? -intBetween(1, 5) : intBetween(0, 10);
  const status: Task["status"] = overdue ? pick(["pending", "in_progress"]) : pick(["pending", "in_progress", "completed"]);
  return {
    id: demoId("task", n),
    user_id: DEMO_USER_ID,
    title: `${pick(TASK_TEMPLATES[type])} — ${lead.name}`,
    description: `Related to ${lead.property ?? "their search"} in ${lead.preferred_area ?? "the area"}.`,
    lead_id: lead.id,
    type,
    priority: lead.lead_score && lead.lead_score >= 7 ? "high" : lead.lead_score && lead.lead_score >= 4.5 ? "medium" : "low",
    due_date: daysAgoISO(-dueOffset),
    owner_name: lead.agent,
    status,
    created_at: daysAgoISO(intBetween(1, 20)),
    leads: { id: lead.id, name: lead.name, property: lead.property },
  };
}

function buildAdminTask(n: number, title: string): Task {
  return {
    id: demoId("task", n),
    user_id: DEMO_USER_ID,
    title,
    description: null,
    lead_id: null,
    type: "admin",
    priority: pick(["low", "medium"]),
    due_date: daysAgoISO(-intBetween(1, 14)),
    owner_name: "Alex Morgan",
    status: pick(["pending", "in_progress", "completed"]),
    created_at: daysAgoISO(intBetween(1, 15)),
    leads: null,
  };
}

function generate(): Task[] {
  const tasks: Task[] = [];
  let n = 1;

  DEMO_LEADS.filter((l) => l.status !== "won" && l.status !== "lost")
    .filter(() => chance(0.55))
    .forEach((lead) => tasks.push(buildLeadTask(n++, lead)));

  ADMIN_TASKS.forEach((title) => tasks.push(buildAdminTask(n++, title)));

  return tasks;
}

export const DEMO_TASKS: Task[] = generate();
