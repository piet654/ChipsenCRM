import { getLeads } from "@/lib/data/leads";
import AnalyticsClient from "@/components/AnalyticsClient";

export default async function AnalyticsPage() {
  const leads = await getLeads();

  return (
    <main className="flex-1 p-8 overflow-y-auto bg-[#F8FAFC]">
      <AnalyticsClient leads={leads} />
    </main>
  );
}
