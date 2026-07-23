import { DEMO_LEADS } from "./fixtures/leads";
import { DEMO_PROPERTIES } from "./fixtures/properties";
import { DEMO_APPOINTMENTS } from "./fixtures/appointments";
import { DEMO_TASKS } from "./fixtures/tasks";
import { DEMO_LEAD_ACTIVITY, getDemoLeadActivity } from "./fixtures/leadActivity";
import { DEMO_NOTIFICATIONS } from "./fixtures/notifications";
import { DEMO_AGENT, DEMO_AGENTS, DEMO_TEAMMATES, DEMO_TEAM_NAME } from "./fixtures/agents";
import type { Lead, Property, Appointment, Task, Notification } from "@/types";

// Dev-time referential-integrity check — catches a fixture edit that
// orphans a lead_id reference before it ships as a silent bug.
if (process.env.NODE_ENV !== "production") {
  const leadIds = new Set(DEMO_LEADS.map((l) => l.id));
  const missing: string[] = [];
  DEMO_APPOINTMENTS.forEach((a) => { if (a.lead_id && !leadIds.has(a.lead_id)) missing.push(`appointment ${a.id} -> lead ${a.lead_id}`); });
  DEMO_TASKS.forEach((t) => { if (t.lead_id && !leadIds.has(t.lead_id)) missing.push(`task ${t.id} -> lead ${t.lead_id}`); });
  DEMO_LEAD_ACTIVITY.forEach((a) => { if (!leadIds.has(a.lead_id)) missing.push(`activity ${a.id} -> lead ${a.lead_id}`); });
  if (missing.length) {
    throw new Error(`[demo fixtures] Dangling lead references:\n${missing.join("\n")}`);
  }
}

export function getDemoLeads(): Lead[] {
  return DEMO_LEADS;
}
export function getDemoLeadById(id: string): Lead | null {
  return DEMO_LEADS.find((l) => l.id === id) ?? null;
}
export function getDemoProperties(): Property[] {
  return DEMO_PROPERTIES;
}
export function getDemoPropertyById(id: string): Property | null {
  return DEMO_PROPERTIES.find((p) => p.id === id) ?? null;
}
export function getDemoAppointments(): Appointment[] {
  return DEMO_APPOINTMENTS;
}
export function getDemoAppointmentsForLead(leadId: string): Appointment[] {
  return DEMO_APPOINTMENTS.filter((a) => a.lead_id === leadId);
}
export function getDemoTasks(): Task[] {
  return DEMO_TASKS;
}
export function getDemoNotifications(): Notification[] {
  return DEMO_NOTIFICATIONS;
}

export { getDemoLeadActivity };
export { DEMO_AGENT, DEMO_AGENTS, DEMO_TEAMMATES, DEMO_TEAM_NAME };
