import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ tasks: [] });

  const { data } = await supabase
    .from("tasks")
    .select("*, leads(id, name, property)")
    .eq("user_id", user.id)
    .order("due_date", { ascending: true, nullsFirst: false });

  return NextResponse.json({ tasks: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { data: profile } = await supabase.from("profiles").select("name").eq("id", user.id).single();

  const { data, error } = await supabase.from("tasks").insert({
    user_id: user.id,
    title: body.title,
    description: body.description || null,
    lead_id: body.lead_id || null,
    type: body.type || "task",
    priority: body.priority || "medium",
    due_date: body.due_date || null,
    owner_name: profile?.name ?? user.email ?? "Me",
    status: "pending",
  }).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ task: data });
}
