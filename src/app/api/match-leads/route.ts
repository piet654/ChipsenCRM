import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getOpenAIClient } from "@/lib/openai";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoPropertyById, getDemoLeads } from "@/lib/demo";

export async function POST(request: NextRequest) {
  const { propertyId } = await request.json();

  if (isDemoMode()) {
    const property = getDemoPropertyById(propertyId);
    if (!property) return NextResponse.json({ error: "Property not found" });

    await new Promise((r) => setTimeout(r, 500 + Math.random() * 400));

    const candidates = getDemoLeads()
      .filter((l) => l.status !== "won" && l.status !== "lost")
      .filter((l) => Number(l.budget ?? 0) >= Number(property.price ?? 0) * 0.75)
      .sort((a, b) => (b.lead_score ?? 0) - (a.lead_score ?? 0))
      .slice(0, 3);

    const matches = candidates.map((lead, i) => ({
      lead_id: lead.id,
      name: lead.name,
      status: lead.status,
      lead_score: lead.lead_score,
      match_score: Math.max(60, 95 - i * 12),
      reasoning: `Budget of €${Number(lead.budget ?? 0).toLocaleString("en-IE")} comfortably covers this property, and their interest in ${lead.preferred_area ?? "the area"} lines up with ${property.location ?? "this location"}.`,
    }));

    return NextResponse.json({ matches });
  }

  const supabase = await createSupabaseServerClient();

  const { data: property, error: propertyError } = await supabase
    .from("properties")
    .select("*")
    .eq("id", propertyId)
    .single();

  if (propertyError || !property) {
    return NextResponse.json({ error: "Property not found" });
  }

  const { data: leads, error: leadsError } = await supabase
    .from("leads")
    .select("*");

  if (leadsError) {
    return NextResponse.json({ error: leadsError.message });
  }

  const candidates = (leads ?? [])
    .filter((lead) => lead.status !== "won" && lead.status !== "lost")
    .sort((a, b) => (b.lead_score ?? 0) - (a.lead_score ?? 0))
    .slice(0, 30);

  if (candidates.length === 0) {
    return NextResponse.json({ matches: [] });
  }

  const propertyDetails = `
Property
--------
Name: ${property.name}
Type: ${property.property_type || "Unknown"}
Price: ${property.price ? `€${Number(property.price).toLocaleString("en-IE")}` : "Price on request"}
Location: ${property.location || "Unknown"}
Size: ${property.square_meters ? `${property.square_meters} m²` : "Unknown"}
Bedrooms: ${property.bedrooms ?? "Unknown"}
Bathrooms: ${property.bathrooms ?? "Unknown"}
Garden: ${property.garden_size ? `${property.garden_size} m²` : "None"}
Energy Label: ${property.energy_label || "Unknown"}
Description: ${property.description || "No description provided."}
`;

  const leadsContext = candidates
    .map(
      (lead, i) => `
Lead ${i + 1}
ID: ${lead.id}
Name: ${lead.name}
Status: ${lead.status}
Budget: ${lead.budget || "Unknown"}
Timeline: ${lead.timeline || "Unknown"}
Financing: ${lead.financing || "Unknown"}
Motivation: ${lead.motivation || "Unknown"}
Currently Interested Property: ${lead.property || "None specified"}
Notes: ${lead.notes || "No notes"}
Lead Score: ${lead.lead_score ?? "Not scored"}
`
    )
    .join("\n---\n");

  const client = getOpenAIClient();
  if (!client) return NextResponse.json({ error: "AI is not configured" });

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `
You are an expert real estate matchmaker. Given one property and a list of leads, identify the top 3 leads who are the best fit to buy this specific property.

Base your ranking on genuine compatibility:
- Budget vs price (a budget close to or above the price is a strong fit; a budget well under the price is a weak fit)
- Stated motivation, timeline and notes vs what this property offers
- Whether their notes or stated property interest mention features this property has (bedrooms, location, garden, type, etc.)
- Financing readiness (cash buyers or pre-approved leads who can move fast are stronger fits)

Read each lead's notes carefully — they often contain the most specific signal about what that person actually wants.

Only recommend leads that are genuinely plausible buyers for this property. Do not pad the list with poor fits if fewer than 3 strong candidates exist — return fewer matches instead.

Return ONLY valid JSON in this exact structure:
{
  "matches": [
    { "lead_id": "uuid-from-list", "match_score": 92, "reasoning": "Specific 1-2 sentence explanation referencing actual details from the lead's notes/fields and the property." }
  ]
}

Order matches from best to worst fit. Maximum 3 matches. Use the exact "ID" value given for each lead as "lead_id".
`,
      },
      {
        role: "user",
        content: `
${propertyDetails}

Candidate Leads
---------------
${leadsContext}

Identify the top 3 leads for this property.
`,
      },
    ],
  });

  const raw = completion.choices[0].message.content ?? "{}";

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "AI returned invalid JSON" });
  }

  const matches = (parsed.matches ?? [])
    .map((m: { lead_id: string; match_score: number; reasoning: string }) => {
      const lead = candidates.find((l) => String(l.id) === String(m.lead_id));
      if (!lead) return null;
      return {
        lead_id: lead.id,
        name: lead.name,
        status: lead.status,
        lead_score: lead.lead_score,
        match_score: m.match_score,
        reasoning: m.reasoning,
      };
    })
    .filter(Boolean)
    .slice(0, 3);

  return NextResponse.json({ matches });
}
