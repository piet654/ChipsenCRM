// Shared entity shapes reconstructed from the Supabase schema + component
// usage across the app. Kept permissive ([key: string]: unknown) since no
// generated Supabase types exist — the goal is to give map/reduce callbacks
// a concrete parameter type (fixing implicit-`any` build errors) without
// forcing a big strict-typing migration across ~70 components.

export interface Lead {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  property?: string | null;
  property_type?: string | null;
  preferred_area?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  budget?: string | null;
  timeline?: string | null;
  financing?: string | null;
  motivation?: string | null;
  status: "new" | "contacted" | "appointment booked" | "won" | "lost" | string;
  agent?: string | null;
  lead_source?: string | null;
  lead_score?: number | null;
  lead_temperature?: string | null;
  temperature?: string | null;
  conversion_probability?: number | string | null;
  follow_up_urgency?: string | null;
  next_action?: string | null;
  best_contact_method?: string | null;
  ai_summary?: string | null;
  reasoning?: string | null;
  risks?: string | null;
  score_reason?: string | null;
  follow_up_message?: string | null;
  whatsapp_follow_up?: string | null;
  notes?: string | null;
  last_contact_date?: string | null;
  lost_reason?: string | null;
  created_at: string;
  updated_at?: string | null;
  company?: string | null;
  job_title?: string | null;
  confidence?: string | null;
  missing_fields?: string[] | null;
  analysis_hash?: string | null;
  analysis_version?: string | null;
  last_analyzed_at?: string | null;
  relationship_summary?: string | null;
  [key: string]: unknown;
}

export interface Property {
  id: string;
  name: string;
  location?: string | null;
  price?: number | string | null;
  property_type?: string | null;
  status: "available" | "under offer" | "sold" | string;
  square_meters?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  garden_size?: number | null;
  energy_label?: string | null;
  image_urls?: string[] | null;
  description?: string | null;
  created_at: string;
  [key: string]: unknown;
}

export interface Appointment {
  id: string;
  lead_id?: string | null;
  user_id?: string | null;
  title: string;
  scheduled_at: string;
  duration_minutes?: number | null;
  location?: string | null;
  notes?: string | null;
  description?: string | null;
  status: "scheduled" | "completed" | "no_show" | "cancelled" | string;
  agent?: string | null;
  reminder_sent_at?: string | null;
  created_at: string;
  leads?: { id: string; name: string; email?: string | null } | null;
  [key: string]: unknown;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description?: string | null;
  lead_id?: string | null;
  type: "call" | "email" | "admin" | "meeting" | "task" | string;
  priority: "high" | "medium" | "low" | string;
  due_date?: string | null;
  owner_name?: string | null;
  status: "pending" | "in_progress" | "completed" | string;
  created_at: string;
  leads?: { id: string; name: string; property?: string | null } | null;
  [key: string]: unknown;
}

export interface Notification {
  id: string;
  user_id?: string | null;
  type: "email" | "lead" | "appointment" | "ai" | "system" | string;
  title: string;
  body?: string | null;
  link?: string | null;
  read: boolean;
  created_at: string;
  [key: string]: unknown;
}

export interface FocusItem {
  id: string;
  user_id?: string | null;
  lead_id?: string | null;
  signal_type: string;
  title: string;
  explanation: string;
  action_label: string;
  action_type?: string | null;
  intent?: string | null;
  priority: number;
  why_this_matters?: string | null;
  why_now?: string | null;
  framing?: string | null;
  best_done_by?: string | null;
  based_on?: string | null;
  estimated_minutes?: number | null;
  expires_at?: string | null;
  resolved_at?: string | null;
  created_at: string;
  leads?: {
    id: string; name: string; phone?: string | null; email?: string | null;
    lead_score?: number | null; follow_up_message?: string | null; whatsapp_follow_up?: string | null;
  } | null;
  [key: string]: unknown;
}

export interface LeadActivity {
  id: string;
  lead_id: string;
  user_id?: string | null;
  type: string;
  title: string;
  detail?: string | null;
  created_at: string;
  [key: string]: unknown;
}

export interface Profile {
  id: string;
  name?: string | null;
  avatar_url?: string | null;
  team_name?: string | null;
  role?: string | null;
  department?: string | null;
  status?: string | null;
  phone?: string | null;
  email_style_example?: string | null;
  whatsapp_style_example?: string | null;
  ai_personality?: Record<string, unknown> | null;
  ai_automation?: Record<string, unknown> | null;
  notification_settings?: { channels?: Record<string, boolean> } | null;
  gmail_email?: string | null;
  [key: string]: unknown;
}
