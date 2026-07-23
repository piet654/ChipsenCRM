import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isDemoMode } from "@/lib/demo/config";

const FULL_PERMISSIONS = {
  dashboard: true, analytics: true, leads: true, pipeline: true,
  calendar: true, properties: true, inbox: true, tasks: true,
  settings: true, team: true, billing: true, export: true,
  delete_records: true, manage_members: true, manage_roles: true,
};

// GET: returns current user's permissions based on their role
export async function GET() {
  if (isDemoMode()) return NextResponse.json({ role: "admin", permissions: FULL_PERMISSIONS });

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ permissions: {}, role: "agent" });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = profile?.role ?? "agent";

  const { data: roleData } = await supabase
    .from("team_roles")
    .select("permissions")
    .eq("id", role)
    .single();

  // Owners always have full access regardless of role table
  if (role === "owner") {
    return NextResponse.json({
      role,
      permissions: {
        dashboard: true, analytics: true, leads: true, pipeline: true,
        calendar: true, properties: true, inbox: true, tasks: true,
        settings: true, team: true, billing: true, export: true,
        delete_records: true, manage_members: true, manage_roles: true,
      },
    });
  }

  return NextResponse.json({ role, permissions: roleData?.permissions ?? {} });
}

// GET all roles with permissions (for Roles & Permissions tab)
export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Check user is owner or manager
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!["owner", "manager"].includes(profile?.role ?? "")) {
    return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
  }

  const { roleId, permissions } = await request.json();
  if (!roleId) return NextResponse.json({ error: "Missing roleId" }, { status: 400 });

  // Owners cannot have their permissions reduced
  if (roleId === "owner") return NextResponse.json({ error: "Cannot modify owner permissions" }, { status: 403 });

  const { error } = await supabase
    .from("team_roles")
    .update({ permissions })
    .eq("id", roleId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
