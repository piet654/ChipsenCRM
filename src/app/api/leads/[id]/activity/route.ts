import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ activity: [] });

  const { id } = await params;

  const { data } = await supabase
    .from("lead_activity")
    .select("id, type, title, detail, created_at, user_id, profiles(name)")
    .eq("lead_id", id)
    .order("created_at", { ascending: false })
    .limit(50);

  return NextResponse.json({ activity: data ?? [] });
}
