import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { calcHoursSaved } from "@/lib/trackUsage";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ stats: null });

  const { data: rows } = await supabase
    .from("ai_usage")
    .select("type, created_at")
    .eq("user_id", user.id);

  if (!rows) return NextResponse.json({ stats: { total: 0, emails: 0, whatsapps: 0, summaries: 0, propertyDescriptions: 0, hoursSaved: 0 } });

  const emails              = rows.filter(r => r.type === "email").length;
  const whatsapps           = rows.filter(r => r.type === "whatsapp").length;
  const summaries           = rows.filter(r => r.type === "summary").length;
  const propertyDescs       = rows.filter(r => r.type === "property_description").length;
  const messages            = rows.filter(r => r.type === "message").length;
  const total               = rows.length;
  const hoursSaved          = calcHoursSaved(rows);

  return NextResponse.json({
    stats: { total, emails, whatsapps, summaries, propertyDescriptions: propertyDescs, messages, hoursSaved },
  });
}
