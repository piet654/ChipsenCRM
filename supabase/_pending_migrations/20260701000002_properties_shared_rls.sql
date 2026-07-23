-- Properties stay a fully shared table — every logged-in user can see and
-- manage every property, with no per-account binding (unlike appointments).

alter table properties enable row level security;

drop policy if exists "Authenticated users can view properties" on properties;
drop policy if exists "Authenticated users can insert properties" on properties;
drop policy if exists "Authenticated users can update properties" on properties;
drop policy if exists "Authenticated users can delete properties" on properties;

create policy "Authenticated users can view properties"
  on properties for select to authenticated using (true);

create policy "Authenticated users can insert properties"
  on properties for insert to authenticated with check (true);

create policy "Authenticated users can update properties"
  on properties for update to authenticated using (true);

create policy "Authenticated users can delete properties"
  on properties for delete to authenticated using (true);
