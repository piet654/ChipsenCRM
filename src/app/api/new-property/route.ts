import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAutomation } from "@/lib/getAutomation";
import { getOpenAIClient } from "@/lib/openai";
import { trackUsage } from "@/lib/trackUsage";

export async function POST(request: NextRequest) {
  const { name, price, property_type, bedrooms, bathrooms, status, description, location, square_meters, image_urls, garden_size, energy_label } = await request.json();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("properties")
    .insert({ name, price, property_type, bedrooms, bathrooms, status, description, location, square_meters, image_urls, garden_size, energy_label })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message });

  // Auto-generate description if enabled and none was provided
  if (user && !description?.trim()) {
    const automation = await getAutomation(supabase, user.id);
    if (automation.propertyDescriptions) {
      // Fire and forget
      (async () => {
        try {
          const client = getOpenAIClient();
          if (!client) return;

          const details = [
            `Property: ${name}`,
            property_type ? `Type: ${property_type}` : null,
            location ? `Location: ${location}` : null,
            price ? `Price: €${Number(price).toLocaleString("en-IE")}` : null,
            square_meters ? `Size: ${square_meters} m²` : null,
            bedrooms != null ? `Bedrooms: ${bedrooms}` : null,
            bathrooms != null ? `Bathrooms: ${bathrooms}` : null,
            garden_size ? `Garden: ${garden_size} m²` : null,
            energy_label ? `Energy label: ${energy_label}` : null,
          ].filter(Boolean).join("\n");

          const completion = await client.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: "You are a professional Dutch real estate copywriter. Write a compelling, factual property description in English (2-3 sentences). Focus on the key selling points. No made-up details. No markdown.",
              },
              { role: "user", content: details },
            ],
          });

          const aiDescription = completion.choices[0].message.content ?? "";
          if (aiDescription) {
            await supabase.from("properties").update({ description: aiDescription }).eq("id", data.id);
            await trackUsage(supabase, user.id, "property_description");
          }
        } catch {}
      })();
    }
  }

  return NextResponse.json({ success: true, property: data });
}
