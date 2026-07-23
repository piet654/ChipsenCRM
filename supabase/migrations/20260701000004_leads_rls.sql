-- The leads table had no row level security at all, meaning anyone with
-- the public anon key (always extractable from the deployed client
-- bundle) could read or write every lead directly through the REST API,
-- completely bypassing the app's login page. This locks it down to
-- authenticated users only, matching how `properties` already works:
-- shared across every logged-in agent, not user-scoped.

alter table leads enable row level security;

drop policy if exists "Authenticated users can view leads" on leads;
drop policy if exists "Authenticated users can insert leads" on leads;
drop policy if exists "Authenticated users can update leads" on leads;
drop policy if exists "Authenticated users can delete leads" on leads;

create policy "Authenticated users can view leads"
  on leads for select to authenticated using (true);

create policy "Authenticated users can insert leads"
  on leads for insert to authenticated with check (true);

create policy "Authenticated users can update leads"
  on leads for update to authenticated using (true);

create policy "Authenticated users can delete leads"
  on leads for delete to authenticated using (true);
