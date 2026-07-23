import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { sanitizeSearch, sanitizeForOrFilter } from "@/lib/sanitize";

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("q") ?? "";
  const q = sanitizeSearch(raw);
  const qSafe = sanitizeForOrFilter(q);

  if (!qSafe || qSafe.length < 2) return NextResponse.json({ leads: [], properties: [], appointments: [] });

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ leads: [], properties: [], appointments: [] });

  const [leadsRes, propertiesRes, appointmentsRes] = await Promise.all([
    supabase
      .from("leads")
      .select("id, name, email, phone, status, budget")
      .or(`name.ilike.%${qSafe}%,email.ilike.%${qSafe}%,phone.ilike.%${qSafe}%`)
      .limit(5),
    supabase
      .from("properties")
      .select("id, name, location, price, property_type, status")
      .or(`name.ilike.%${qSafe}%,location.ilike.%${qSafe}%`)
      .limit(5),
    supabase
      .from("appointments")
      .select("id, title, scheduled_at, location, leads(name)")
      .eq("agent", user.user_metadata?.name ?? user.email ?? "")
      .or(`title.ilike.%${qSafe}%,location.ilike.%${qSafe}%`)
      .limit(5),
  ]);

  return NextResponse.json({
    leads: leadsRes.data ?? [],
    properties: propertiesRes.data ?? [],
    appointments: appointmentsRes.data ?? [],
  });
}
