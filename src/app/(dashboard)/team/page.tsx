export const dynamic = "force-dynamic";

import TeamClient from "@/components/TeamClient";
import { getCurrentUserProfile } from "@/lib/data/profile";

export default async function TeamPage() {
  const { user, profile } = await getCurrentUserProfile();

  return (
    <main
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
        background: "#F8FAFC",
      }}
    >
      <TeamClient
        currentUserId={user?.id ?? ""}
        currentUserRole={profile?.role ?? "agent"}
        teamName={profile?.team_name ?? null}
      />
    </main>
  );
}
