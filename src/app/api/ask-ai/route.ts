import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getOpenAIClient } from "@/lib/openai";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoLeads } from "@/lib/demo";

export async function POST(request: NextRequest) {
  const { query } = await request.json();
  if (!query?.trim()) return NextResponse.json({ error: "No query" }, { status: 400 });

  if (isDemoMode()) {
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 400));
    const leads = getDemoLeads();
    const hot = leads.filter((l) => l.lead_temperature === "Hot Lead" || l.lead_temperature === "Priority Lead").length;
    const answer =
      `You're viewing Chipsen in Demo Mode, so I can't run a live AI query here — but here's a snapshot of this sample workspace: ${leads.length} leads total, ${hot} of them Hot or Priority. ` +
      `Try opening a lead and clicking "Regenerate" to see a full AI analysis, or ask again once you've connected a real OpenAI key.`;
    return NextResponse.json({ answer });
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Gather context: recent leads, upcoming appointments, open tasks
  const today = new Date().toISOString().slice(0, 10);
  const in7 = new Date(Date.now() + 7 * 86400000).toISOString();

  const [{ data: leads }, { data: appointments }, { data: tasks }] = await Promise.all([
    supabase.from("leads").select("name, status, property, budget, next_action").order("created_at", { ascending: false }).limit(10),
    supabase.from("appointments").select("title, scheduled_at, location, leads(name)").gte("scheduled_at", today).lte("scheduled_at", in7).order("scheduled_at").limit(5),
    supabase.from("tasks").select("title, priority, due_date, status").eq("user_id", user.id).neq("status", "completed").order("due_date", { nullsFirst: false }).limit(8),
  ]);

  const { data: profile } = await supabase.from("profiles").select("name").eq("id", user.id).single();

  const context = [
    `Agent: ${profile?.name ?? "Unknown"}`,
    `Today: ${new Date().toLocaleDateString("en-IE", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`,
    leads?.length ? `\nRecent leads:\n${leads.map(l => `- ${l.name} (${l.status})${l.property ? " · " + l.property : ""}${l.next_action ? " → " + l.next_action : ""}`).join("\n")}` : "",
    appointments?.length ? `\nUpcoming appointments:\n${appointments.map(a => `- ${a.title} with ${(a.leads as any)?.name ?? "?"} on ${new Date(a.scheduled_at).toLocaleDateString("en-IE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${a.location ? " at " + a.location : ""}`).join("\n")}` : "",
    tasks?.length ? `\nOpen tasks:\n${tasks.map(t => `- [${t.priority}] ${t.title}${t.due_date ? " (due " + new Date(t.due_date).toLocaleDateString("en-IE", { day: "numeric", month: "short" }) + ")" : ""}`).join("\n")}` : "",
  ].filter(Boolean).join("\n");

  const client = getOpenAIClient();
  if (!client) return NextResponse.json({ error: "AI is not configured" }, { status: 503 });

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are Chipsen AI, a smart assistant built into a real estate CRM. You help agents with their daily work — writing emails, planning follow-ups, summarizing leads, and giving strategic advice.

Be concise and actionable. When writing emails or messages, write the full draft. When giving advice, be specific. Use the agent's context below to personalise every response.

Context:
${context}

Keep responses under 300 words unless you're writing a full draft. No markdown headers. Use plain paragraphs or short bullet lists.`,
      },
      { role: "user", content: query },
    ],
  });

  const answer = completion.choices[0].message.content ?? "";
  return NextResponse.json({ answer });
}
