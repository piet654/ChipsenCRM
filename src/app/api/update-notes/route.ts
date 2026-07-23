import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(request: NextRequest) {
  const { leadId, notes } = await request.json();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("leads")
    .update({ notes })
    .eq("id", leadId);

  if (error) {
    return NextResponse.json({
      error: error.message,
    });
  }

  return NextResponse.json({
    success: true,
  });
}