import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

// GET — fetch notifications for current user
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ notifications: [] });

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return NextResponse.json({ notifications: data ?? [] });
}

// POST — mark one or all as read, or create a notification
export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();

  if (body.action === "mark_read") {
    if (body.id) {
      await supabase.from("notifications").update({ read: true }).eq("id", body.id).eq("user_id", user.id);
    } else {
      // Mark all as read
      await supabase.from("notifications").update({ read: true }).eq("user_id", user.id);
    }
    return NextResponse.json({ success: true });
  }

  if (body.action === "delete") {
    if (body.id) {
      await supabase.from("notifications").delete().eq("id", body.id).eq("user_id", user.id);
    } else {
      await supabase.from("notifications").delete().eq("user_id", user.id);
    }
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
