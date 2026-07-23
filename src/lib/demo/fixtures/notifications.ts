import { demoId } from "../ids";
import { DEMO_USER_ID } from "../config";
import { daysAgoISO, intBetween, chance } from "../rng";
import { DEMO_LEADS } from "./leads";
import { DEMO_APPOINTMENTS } from "./appointments";
import type { Notification } from "@/types";

function generate(): Notification[] {
  const items: Notification[] = [];
  let n = 1;

  DEMO_LEADS.filter((l) => l.status === "won").slice(0, 3).forEach((lead) => {
    items.push({
      id: demoId("notif", n++),
      user_id: DEMO_USER_ID,
      type: "lead",
      title: "Deal won 🎉",
      body: `${lead.name} has been marked as Won. A follow-up draft has been generated.`,
      link: `/leads/${lead.id}`,
      read: chance(0.5),
      created_at: daysAgoISO(intBetween(1, 20)),
    });
  });

  DEMO_LEADS.filter((l) => l.status === "new").slice(0, 4).forEach((lead) => {
    items.push({
      id: demoId("notif", n++),
      user_id: DEMO_USER_ID,
      type: "lead",
      title: "New lead assigned",
      body: `${lead.name} enquired via ${lead.lead_source ?? "the website"}.`,
      link: `/leads/${lead.id}`,
      read: chance(0.3),
      created_at: daysAgoISO(intBetween(0, 10)),
    });
  });

  DEMO_APPOINTMENTS.filter((a) => a.status === "scheduled").slice(0, 3).forEach((appt) => {
    items.push({
      id: demoId("notif", n++),
      user_id: DEMO_USER_ID,
      type: "appointment",
      title: "Upcoming appointment",
      body: `${appt.title} with ${appt.leads?.name ?? "a lead"} coming up.`,
      link: appt.lead_id ? `/leads/${appt.lead_id}` : "/calendar",
      read: chance(0.4),
      created_at: daysAgoISO(intBetween(0, 5)),
    });
  });

  items.push({
    id: demoId("notif", n++),
    user_id: DEMO_USER_ID,
    type: "ai",
    title: "Weekly AI summary ready",
    body: "Your pipeline summary for this week is ready to review.",
    link: "/analytics",
    read: true,
    created_at: daysAgoISO(6),
  });

  items.push({
    id: demoId("notif", n++),
    user_id: DEMO_USER_ID,
    type: "system",
    title: "Welcome to Chipsen",
    body: "You're viewing a fully populated Demo Mode workspace — explore leads, pipeline, calendar and more.",
    link: "/",
    read: false,
    created_at: daysAgoISO(0),
  });

  return items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export const DEMO_NOTIFICATIONS: Notification[] = generate();
