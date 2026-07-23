import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { trackLeadActivity } from "@/lib/trackLeadActivity";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("name").eq("id", user.id).single();
  const agentName = profile?.name ?? user.email ?? "Unknown";

  const { rows } = await request.json() as { rows: Record<string, string>[] };
  if (!rows?.length) return NextResponse.json({ error: "No rows" }, { status: 400 });

  // Translate Dutch and non-standard status values to Chipsen statuses
  const STATUS_MAP: Record<string, string> = {
    // Dutch
    nieuw: "new",
    "contact opgenomen": "contacted",
    "bezichtiging gepland": "appointment booked",
    "bezichtiging geboekt": "appointment booked",
    onderhandeling: "contacted",
    inactief: "lost",
    verkocht: "won",
    // English variants
    new: "new",
    contacted: "contacted",
    "appointment booked": "appointment booked",
    viewing_booked: "appointment booked",
    negotiating: "contacted",
    qualified: "contacted",
    won: "won",
    lost: "lost",
    inactive: "lost",
    sold: "won",
    // HubSpot Lead Status values
    open: "new",
    in_progress: "contacted",
    connected: "contacted",
    unqualified: "new",
    // HubSpot Lifecycle Stage values (fallback if lifecycle stage mapped to status)
    subscriber: "new",
    lead: "new",
    marketingqualifiedlead: "contacted",
    salesqualifiedlead: "contacted",
    opportunity: "contacted",
    customer: "won",
  };

  function mapStatus(raw: string): string {
    return STATUS_MAP[raw.toLowerCase().trim()] ?? "new";
  }

  const leadsToInsert = rows
    .filter(row => row.name?.trim())
    .map(row => {
      // Parse lead_score — must be a number 0–10
      const rawScore = row.lead_score?.trim();
      const parsedScore = rawScore ? Number(rawScore) : null;
      const lead_score = parsedScore !== null && !isNaN(parsedScore) && parsedScore >= 0 && parsedScore <= 10
        ? parsedScore : null;

      return {
        name: row.name?.trim(),
        email: row.email?.trim() || null,
        phone: row.phone?.trim() || null,
        budget: row.budget?.trim() || null,
        timeline: row.timeline?.trim() || null,
        financing: row.financing?.trim() || null,
        motivation: row.motivation?.trim() || null,
        notes: row.notes?.trim() || null,
        property: row.property?.trim() || null,
        lead_source: row.lead_source?.trim() || "CSV Import",
        status: mapStatus(row.status || "new"),
        agent: row.agent?.trim() || agentName,
        ...(lead_score !== null && { lead_score }),
        // Operational metadata — stored silently, not surfaced prominently in UI
        ...(row.company?.trim()           && { company: row.company.trim() }),
        ...(row.job_title?.trim()         && { job_title: row.job_title.trim() }),
        // Last activity date from source CRM — initialises Working Set correctly on import
        ...(row.last_contact_date?.trim() && { last_contact_date: new Date(row.last_contact_date.trim()).toISOString().split("T")[0] }),
      };
    });

  if (!leadsToInsert.length) return NextResponse.json({ error: "No valid rows (name is required)" }, { status: 400 });

  const { data: inserted, error } = await supabase
    .from("leads")
    .insert(leadsToInsert)
    .select("id, name");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  for (const lead of inserted ?? []) {
    await trackLeadActivity(supabase, lead.id, user.id, "created", "Lead imported", "Imported via CSV");
  }

  return NextResponse.json({ success: true, imported: inserted?.length ?? 0 });
}
