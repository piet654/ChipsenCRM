import { demoId } from "../ids";
import { pick, intBetween, chance, daysAgoISO } from "../rng";
import { DEMO_USER_ID } from "../config";
import { DEMO_LEADS } from "./leads";
import type { Appointment } from "@/types";

const APPOINTMENT_TYPES = ["Property Viewing", "Follow-up Call", "Meeting", "Online"];
const LOCATIONS = ["At the property", "Chipsen office", "Video call", "Phone call", null];

function buildAppointment(n: number, lead: (typeof DEMO_LEADS)[number], offsetDays: number, status: Appointment["status"]): Appointment {
  return {
    id: demoId("appt", n),
    lead_id: lead.id,
    user_id: DEMO_USER_ID,
    title: pick(APPOINTMENT_TYPES),
    scheduled_at: daysAgoISO(-offsetDays),
    duration_minutes: pick([30, 45, 60]),
    location: pick(LOCATIONS),
    notes: chance(0.5) ? `Regarding ${lead.property ?? "their property search"} — budget €${Number(lead.budget ?? 0).toLocaleString("en-IE")}.` : null,
    description: chance(0.3) ? `Follow-up for ${lead.name}` : null,
    status,
    agent: lead.agent,
    reminder_sent_at: status === "scheduled" && offsetDays > 0 ? null : daysAgoISO(-offsetDays + 1),
    created_at: daysAgoISO(intBetween(1, 30)),
    leads: { id: lead.id, name: lead.name, email: lead.email },
  };
}

function generate(): Appointment[] {
  const appointments: Appointment[] = [];
  let n = 1;

  // Upcoming: leads with "appointment booked" status always get a future viewing
  DEMO_LEADS.filter((l) => l.status === "appointment booked").forEach((lead) => {
    appointments.push(buildAppointment(n++, lead, intBetween(1, 10), "scheduled"));
  });

  // A handful of extra upcoming appointments for contacted/new leads (shows a fuller calendar)
  DEMO_LEADS.filter((l) => l.status === "contacted" || l.status === "new")
    .filter(() => chance(0.35))
    .forEach((lead) => {
      appointments.push(buildAppointment(n++, lead, intBetween(1, 14), "scheduled"));
    });

  // Past completed appointments for won leads and some contacted ones
  DEMO_LEADS.filter((l) => l.status === "won" || l.status === "contacted")
    .filter(() => chance(0.6))
    .forEach((lead) => {
      appointments.push(buildAppointment(n++, lead, -intBetween(2, 60), "completed"));
    });

  // A few cancellations / no-shows for texture
  DEMO_LEADS.filter((l) => l.status === "lost")
    .filter(() => chance(0.4))
    .forEach((lead) => {
      appointments.push(buildAppointment(n++, lead, -intBetween(5, 40), pick(["cancelled", "no_show"])));
    });

  return appointments;
}

export const DEMO_APPOINTMENTS: Appointment[] = generate();
