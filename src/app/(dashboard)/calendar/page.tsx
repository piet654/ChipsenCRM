import { getCurrentUserProfile } from "@/lib/data/profile";
import { getAppointmentsForAgent } from "@/lib/data/appointments";
import { getLeads } from "@/lib/data/leads";
import CalendarView from "@/components/CalendarView";

export default async function CalendarPage() {
  const { user, profile } = await getCurrentUserProfile();
  const agentName = profile?.name ?? (user?.user_metadata?.name as string | undefined) ?? user?.email ?? "";

  const [appointments, leads] = await Promise.all([
    getAppointmentsForAgent(agentName),
    getLeads(),
  ]);
  const sortedLeads = [...leads].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="h-full bg-[#F8FAFC] overflow-hidden flex flex-col" style={{ padding: "24px 32px 16px" }}>
      {/* Page Header */}
      <div className="flex items-center justify-between" style={{ marginBottom: "20px" }}>
        <div>
          <h1 style={{ fontSize: "36px", fontWeight: 700, letterSpacing: "-0.02em", color: "#0F172A", lineHeight: 1 }}>
            Calendar
          </h1>
          <p style={{ fontSize: "14px", color: "#64748B", marginTop: "4px" }}>
            Schedule and manage appointments with your leads
          </p>
        </div>
      </div>

      <CalendarView appointments={appointments} leads={sortedLeads} agentName={agentName} />
    </main>
  );
}
