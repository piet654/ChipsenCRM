-- Creates the appointments table with per-user scoping: each user only
-- sees and manages their own appointments via RLS.

create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  user_id uuid references auth.users(id),
  title text not null default 'Appointment',
  scheduled_at timestamptz not null,
  duration_minutes integer not null default 30,
  location text,
  notes text,
  status text not null default 'scheduled',
  agent text,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists appointments_lead_id_idx on appointments(lead_id);
create index if not exists appointments_scheduled_at_idx on appointments(scheduled_at);
create index if not exists appointments_user_id_idx on appointments(user_id);

alter table appointments enable row level security;

drop policy if exists "Users can view their own appointments" on appointments;
drop policy if exists "Users can insert their own appointments" on appointments;
drop policy if exists "Users can update their own appointments" on appointments;
drop policy if exists "Users can delete their own appointments" on appointments;

create policy "Users can view their own appointments"
  on appointments for select to authenticated using (user_id = auth.uid());

create policy "Users can insert their own appointments"
  on appointments for insert to authenticated with check (user_id = auth.uid());

create policy "Users can update their own appointments"
  on appointments for update to authenticated using (user_id = auth.uid());

create policy "Users can delete their own appointments"
  on appointments for delete to authenticated using (user_id = auth.uid());
