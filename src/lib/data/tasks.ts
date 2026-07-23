import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoTasks } from "@/lib/demo";
import type { Task } from "@/types";

export async function getTasks(userId?: string): Promise<Task[]> {
  if (isDemoMode()) return getDemoTasks();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("*, leads(id, name, property)")
    .eq("user_id", userId ?? "")
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return (data ?? []) as Task[];
}
