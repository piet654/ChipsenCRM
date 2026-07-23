import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isDemoMode } from "@/lib/demo/config";

export async function GET() {
  if (isDemoMode()) return NextResponse.json({ invitations: [] });

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ invitations: [] });

  const { data } = await supabase
    .from("team_invitations")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  return NextResponse.json({ invitations: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json() as {
    email: string;
    first_name?: string;
    last_name?: string;
    role?: string;
    department?: string;
    message?: string;
  };

  if (isDemoMode()) {
    return NextResponse.json({
      invitation: { id: `demo-invite-${Date.now()}`, status: "pending", created_at: new Date().toISOString(), ...body },
    });
  }

  const { data, error } = await supabase
    .from("team_invitations")
    .insert({
      email: body.email,
      first_name: body.first_name ?? null,
      last_name: body.last_name ?? null,
      role: body.role ?? "agent",
      department: body.department ?? null,
      invited_by: user.id,
      message: body.message ?? null,
      status: "pending",
    })
    .select()
    .single();

  if (error)
    return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ invitation: data });
}
