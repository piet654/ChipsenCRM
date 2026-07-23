import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { sanitizeEmail, sanitizeSearch } from "@/lib/sanitize";

export async function GET(request: NextRequest) {
  try {
    const rawEmail = request.nextUrl.searchParams.get("email") ?? "";
    const email = sanitizeEmail(rawEmail) || rawEmail.trim().slice(0, 320); // keep even if not valid email format
    const subject = sanitizeSearch(request.nextUrl.searchParams.get("subject") ?? "");
    const body = sanitizeSearch(request.nextUrl.searchParams.get("body") ?? "").slice(0, 500);

    if (!email) return NextResponse.json({ lead: null, property: null });

    const supabase = await createSupabaseServerClient();

    // Find lead by email
    const { data: lead } = await supabase
      .from("leads")
      .select("id, name, email, phone, property, agent, status, budget")
      .ilike("email", email.trim())
      .maybeSingle();

    // Fetch all properties for scanning
    const { data: allProps } = await supabase
      .from("properties")
      .select("id, name, location, price, property_type, status, bedrooms, bathrooms, square_meters, image_urls");

    let property = null;
    const searchText = `${subject} ${body}`.toLowerCase();

    // 1. Lead's linked property takes priority
    if (lead?.property && allProps) {
      property = allProps.find(p =>
        p.name.toLowerCase().includes(lead.property!.toLowerCase()) ||
        lead.property!.toLowerCase().includes(p.name.toLowerCase())
      ) ?? null;
    }

    // 2. Scan subject + body for property names
    if (!property && allProps) {
      // Score each property by how many times it appears
      let bestScore = 0;
      for (const p of allProps) {
        let score = 0;
        const nameLower = p.name.toLowerCase();
        const locLower = (p.location ?? "").toLowerCase();
        if (searchText.includes(nameLower)) score += 3;
        if (locLower && searchText.includes(locLower)) score += 1;
        // also check individual words of the name
        const words: string[] = nameLower.split(/\s+/).filter((w: string) => w.length > 3);
        for (const w of words) {
          if (searchText.includes(w)) score += 1;
        }
        if (score > bestScore) { bestScore = score; property = p; }
      }
      if (bestScore === 0) property = null;
    }

    return NextResponse.json({ lead, property, allProperties: allProps ?? [] });
  } catch {
    return NextResponse.json({ lead: null, property: null, allProperties: [] });
  }
}
