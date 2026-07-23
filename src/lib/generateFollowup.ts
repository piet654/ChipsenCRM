import { getOpenAIClient } from "./openai";
import { SupabaseClient } from "@supabase/supabase-js";
import { buildPersonalityInstructions, DEFAULT_PERSONALITY, type AIPersonality } from "./personalityPrompt";
import { trackUsage } from "./trackUsage";
import { trackLeadActivity } from "./trackLeadActivity";

const STATUS_LABELS: Record<string, string> = {
  new: "New", contacted: "Contacted", "appointment booked": "Appointment",
  won: "Won", lost: "Lost",
};

export async function generateFollowupForLead(
  leadId: string,
  supabase: SupabaseClient
): Promise<{ emailMessage: string; whatsappMessage: string } | null> {
  const { data: lead, error } = await supabase
    .from("leads")
    .select("*")
    .eq("id", leadId)
    .single();

  if (error || !lead) return null;

  // Resolve property details
  let property = null;
  if (lead.property) {
    const { data: matched } = await supabase
      .from("properties")
      .select("*")
      .eq("name", lead.property)
      .maybeSingle();
    property = matched;
  }

  // Resolve agent style examples
  const { data: { user } } = await supabase.auth.getUser();
  const { data: agentProfile } = user
    ? await supabase.from("profiles").select("name, email_style_example, whatsapp_style_example, ai_personality").eq("id", user.id).single()
    : { data: null };

  const personality: AIPersonality = agentProfile?.ai_personality ?? DEFAULT_PERSONALITY;
  const personalityInstructions = buildPersonalityInstructions(personality);

  const emailStyleExample = agentProfile?.email_style_example ?? null;
  const whatsappStyleExample = agentProfile?.whatsapp_style_example ?? null;

  const propertyDetails = property
    ? `Property Details\n-----------------\nName: ${property.name}\nType: ${property.property_type || "Unknown"}\nPrice: ${property.price ? `€${Number(property.price).toLocaleString("en-IE")}` : "Price on request"}\nLocation: ${property.location || "Unknown"}\nSize: ${property.square_meters ? `${property.square_meters} m²` : "Unknown"}\nBedrooms: ${property.bedrooms ?? "Unknown"}\nBathrooms: ${property.bathrooms ?? "Unknown"}\nGarden: ${property.garden_size ? `${property.garden_size} m²` : "None"}\nEnergy Label: ${property.energy_label || "Unknown"}\nDescription: ${property.description || "No description provided."}`
    : `Property of interest: ${lead.property || "Not specified"}`;

  const leadContext = `Lead Information\n-----------------\nName: ${lead.name}\nStatus: ${lead.status}\nBudget: ${lead.budget || "Not specified"}\nTimeline: ${lead.timeline || "Not specified"}\nFinancing: ${lead.financing || "Not specified"}\nMotivation: ${lead.motivation || "Not specified"}\nNotes: ${lead.notes || "No notes recorded"}\nLead Score: ${lead.lead_score ?? "Not scored"}\nAI Summary: ${lead.ai_summary || "Not available"}\n\n${propertyDetails}\n\nAgent Name: ${lead.agent || agentProfile?.name || "The Team"}`;

  const isWon = lead.status === "won";

  const emailSystemPrompt = isWon
    ? `You are a real estate agent writing a warm, genuine thank-you email to a client who has just successfully completed a property transaction with you.\n\nWrite a heartfelt, professional message that:\n- Opens by congratulating them on completing the deal\n- Acknowledges the journey together and expresses genuine gratitude for their trust\n- Mentions the property or key details if known\n- Closes with an offer to help with anything they need next\n- Ends with a warm, personal sign-off using the agent's name\n\nKeep it 2-3 short paragraphs, sincere and personal. Do not invent facts. Return only the message body — no subject line, no markdown.${emailStyleExample ? `\n\nMatch this agent's tone:\n\n--- EXAMPLE ---\n${emailStyleExample}\n--- END EXAMPLE ---` : ""}`
    : `You are an experienced real estate agent writing a personalized follow-up email to a lead.\n\nWrite a warm, professional follow-up that:\n- Opens with a personal greeting referencing their specific situation\n- Highlights 2-3 property details that match what this lead is looking for\n- Addresses their timeline and financing naturally\n- Suggests a clear, low-pressure next step\n- Closes with a professional sign-off using the agent's name\n\nBe specific, avoid generic filler. Do not invent facts. Return only the message body — no subject line, no markdown.${emailStyleExample ? `\n\nHere is an example email this agent has written. Closely match their tone:\n\n--- EXAMPLE ---\n${emailStyleExample}\n--- END EXAMPLE ---` : ""}${personalityInstructions}`;

  const whatsappSystemPrompt = isWon
    ? `You are a real estate agent sending a short, warm congratulations WhatsApp message to a client who just completed a property transaction.\n\nWrite a genuine, celebratory message that:\n- Congratulates them warmly and personally\n- References the property or achievement if known\n- Feels like a real person texting, not a template\n- Is 2-4 sentences max, may include 1-2 fitting emojis\n- Closes with the agent's first name only\n\nReturn only the message text, no quotes, no markdown.${whatsappStyleExample ? `\n\nMatch this style:\n\n${whatsappStyleExample}` : ""}`
    : `You are a real estate agent writing a short, personal WhatsApp follow-up message to a lead.\n\nWrite a warm, conversational message that:\n- Feels human and personal, not corporate\n- References something specific about their interest or situation\n- Has a clear soft call-to-action\n- Closes with the agent's first name only\n\nReturn only the message text, no quotes, no markdown.${whatsappStyleExample ? `\n\nMatch this style:\n\n${whatsappStyleExample}` : ""}${personalityInstructions}`;

  const client = getOpenAIClient();
  if (!client) return null;

  const [emailCompletion, whatsappCompletion] = await Promise.all([
    client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "system", content: emailSystemPrompt }, { role: "user", content: leadContext }],
    }),
    client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "system", content: whatsappSystemPrompt }, { role: "user", content: leadContext }],
    }),
  ]);

  const emailMessage = emailCompletion.choices[0].message.content ?? "";
  const whatsappMessage = whatsappCompletion.choices[0].message.content ?? "";

  await supabase.from("leads").update({
    follow_up_message: emailMessage,
    whatsapp_follow_up: whatsappMessage,
  }).eq("id", leadId);

  // Track usage
  if (user) {
    await trackUsage(supabase, user.id, "email");
    await trackUsage(supabase, user.id, "whatsapp");
    await trackLeadActivity(supabase, leadId, user.id, "followup_generated",
      isWon ? "Thank-you messages generated" : "Follow-up drafts generated",
      "Email and WhatsApp drafts ready");
  }

  return { emailMessage, whatsappMessage };
}
