-- Tracks when an agent last contacted this lead.
-- Auto-updated when an appointment is marked "completed";
-- also manually editable on the lead detail page.

alter table leads add column if not exists last_contact_date date;
