import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(request: NextRequest) {
  const { propertyId, name, price, property_type, bedrooms, bathrooms, status, description, location, square_meters, image_urls, garden_size, energy_label } = await request.json();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("properties")
    .update({ name, price, property_type, bedrooms, bathrooms, status, description, location, square_meters, image_urls, garden_size, energy_label })
    .eq("id", propertyId);

  if (error) {
    return NextResponse.json({ error: error.message });
  }

  return NextResponse.json({ success: true });
}
