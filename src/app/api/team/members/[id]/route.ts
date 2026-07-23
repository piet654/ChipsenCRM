import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json() as Record<string, unknown>;

  // Fetch the current user's role
  const { data: currentProfile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single();
  const currentRole = currentProfile?.role ?? "agent";

  // Fetch the target member's current role
  const { data: targetProfile } = await supabase
    .from("profiles").select("role").eq("id", id).single();
  const targetRole = targetProfile?.role ?? "agent";

  // ── Role change permission rules ────────────────────────────────────────────
  if ("role" in body) {
    const newRole = body.role as string;

    // Nobody can grant the owner role (that would be a full takeover)
    if (newRole === "owner") {
      return NextResponse.json({ error: "The owner role cannot be assigned this way." }, { status: 403 });
    }
    // Only owners and managers can change roles
    if (!["owner", "manager"].includes(currentRole)) {
      return NextResponse.json({ error: "You don't have permission to change roles." }, { status: 403 });
    }
    // Managers cannot change the role of other managers or owners
    if (currentRole === "manager" && ["owner", "manager"].includes(targetRole)) {
      return NextResponse.json({ error: "Managers can only change the role of agents and assistants." }, { status: 403 });
    }
    // Cannot change your own role
    if (id === user.id) {
      return NextResponse.json({ error: "You cannot change your own role." }, { status: 403 });
    }
  }

  // Only owners can deactivate members
  if ("is_active" in body && body.is_active === false) {
    if (currentRole !== "owner") {
      return NextResponse.json({ error: "Only owners can remove members." }, { status: 403 });
    }
  }

  const allowed = ["role", "department", "status", "is_active", "phone", "name"];
  const update: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) update[key] = body[key];
  }

  const { error } = await supabase.from("profiles").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: currentProfile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single();
  if (currentProfile?.role !== "owner") {
    return NextResponse.json({ error: "Only owners can remove members." }, { status: 403 });
  }

  const { id } = await params;
  if (id === user.id) {
    return NextResponse.json({ error: "You cannot remove yourself." }, { status: 403 });
  }

  const { error } = await supabase
    .from("profiles").update({ is_active: false }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ success: true });
}
