create table if not exists notifications (
  id          uuid        default gen_random_uuid() primary key,
  user_id     uuid        references auth.users(id) on delete cascade not null,
  type        text        not null, -- 'email' | 'lead' | 'appointment' | 'ai' | 'system'
  title       text        not null,
  body        text,
  link        text,
  read        boolean     default false,
  created_at  timestamptz default now()
);

alter table notifications enable row level security;

create policy "Users see own notifications"
  on notifications for select using (auth.uid() = user_id);

create policy "Users update own notifications"
  on notifications for update using (auth.uid() = user_id);

create policy "Service can insert notifications"
  on notifications for insert with check (true);
