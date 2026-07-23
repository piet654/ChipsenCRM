import { getCurrentUserProfile } from "@/lib/data/profile";
import { getTasks } from "@/lib/data/tasks";
import { getLeads } from "@/lib/data/leads";
import TasksClient from "@/components/TasksClient";

export default async function TasksPage() {
  const { user, profile } = await getCurrentUserProfile();

  const [tasks, leads] = await Promise.all([
    getTasks(user?.id),
    getLeads(),
  ]);
  const sortedLeads = [...leads].sort((a, b) => a.name.localeCompare(b.name));

  const agentName = profile?.name ?? (user?.user_metadata?.name as string | undefined) ?? user?.email ?? "Me";

  return (
    <main className="flex-1 bg-[#F8FAFC] overflow-y-auto">
      <TasksClient initialTasks={tasks} leads={sortedLeads} agentName={agentName} />
    </main>
  );
}
