import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoAppointments, getDemoAppointmentsForLead } from "@/lib/demo";
import type { Appointment } from "@/types";

export async function getAppointments(): Promise<Appointment[]> {
  if (isDemoMode()) return getDemoAppointments();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("*, leads(id, name)")
    .neq("status", "cancelled")
    .order("scheduled_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Appointment[];
}

export async function getAppointmentsForAgent(agentName: string): Promise<Appointment[]> {
  if (isDemoMode()) {
    return getDemoAppointments()
      .filter((a) => a.agent === agentName)
      .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("*, leads(id, name, email)")
    .eq("agent", agentName)
    .order("scheduled_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Appointment[];
}

export async function getAppointmentsForLead(leadId: string): Promise<Appointment[]> {
  if (isDemoMode()) return getDemoAppointmentsForLead(leadId);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("id, title, status, scheduled_at, description")
    .eq("lead_id", leadId)
    .order("scheduled_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Appointment[];
}

export async function getUpcomingAppointments(): Promise<Appointment[]> {
  if (isDemoMode()) {
    return getDemoAppointments()
      .filter((a) => a.status === "scheduled" && new Date(a.scheduled_at) >= new Date())
      .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("lead_id, scheduled_at")
    .gte("scheduled_at", new Date().toISOString())
    .neq("status", "cancelled")
    .order("scheduled_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Appointment[];
}
