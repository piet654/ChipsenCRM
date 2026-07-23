SET ROLE postgres;

create table if not exists public.tasks (
  id           uuid        default gen_random_uuid() primary key,
  user_id      uuid        references auth.users(id) on delete cascade not null,
  title        text        not null,
  description  text,
  lead_id      uuid        references public.leads(id) on delete set null,
  type         text        default 'task',    -- call | email | admin | meeting | task
  priority     text        default 'medium',  -- high | medium | low
  due_date     timestamptz,
  owner_name   text,
  status       text        default 'pending', -- pending | in_progress | completed
  created_at   timestamptz default now()
);

grant all on public.tasks to postgres, anon, authenticated, service_role;
alter table public.tasks enable row level security;

create policy "Users manage own tasks"
  on public.tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
