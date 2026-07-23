SET ROLE postgres;

create table if not exists public.ai_usage (
  id         uuid        default gen_random_uuid() primary key,
  user_id    uuid        references auth.users(id) on delete cascade not null,
  type       text        not null, -- email | whatsapp | summary | property_description | message
  created_at timestamptz default now()
);

grant all on public.ai_usage to postgres, anon, authenticated, service_role;
alter table public.ai_usage enable row level security;

create policy "Users see own usage"
  on public.ai_usage for select using (auth.uid() = user_id);

create policy "Service can insert usage"
  on public.ai_usage for insert with check (true);
