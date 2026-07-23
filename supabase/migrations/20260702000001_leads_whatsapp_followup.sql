-- Adds a separate WhatsApp follow-up column so the CRM can generate and
-- store a channel-appropriate short message alongside the formal email.

alter table leads add column if not exists whatsapp_follow_up text;
