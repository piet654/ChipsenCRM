-- Captures why a lead was lost — the one question we ask when status → lost.
alter table leads add column if not exists lost_reason text;
