import Sidebar from "@/components/Sidebar";
import TopNav from "@/components/TopNav";
import PresenceTracker from "@/components/PresenceTracker";
import { getCurrentUserProfile } from "@/lib/data/profile";
import { ToastProvider } from "@/components/ui/Toast";
import { isDemoMode } from "@/lib/demo/config";
import DemoModeBadge from "@/components/demo/DemoModeBadge";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await getCurrentUserProfile();

  const userName = profile?.name ?? (user?.user_metadata?.name as string | undefined) ?? user?.email ?? "Unknown";
  const userAvatar = profile?.avatar_url ?? null;
  const teamName = profile?.team_name ?? null;

  return (
    <ToastProvider>
      <div className="flex h-screen overflow-hidden bg-white dark:bg-slate-950">
        <PresenceTracker />
        {isDemoMode() && <DemoModeBadge />}
        <Sidebar userName={userName} userAvatar={userAvatar} teamName={teamName} />
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden pt-14 md:pt-0">
          <TopNav />
          <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
        </div>
      </div>
    </ToastProvider>
  );
}
