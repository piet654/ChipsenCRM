-- Adds writing style example fields to profiles so each agent can teach
-- the AI to match their preferred tone for email and WhatsApp messages.

alter table profiles add column if not exists email_style_example text;
alter table profiles add column if not exists whatsapp_style_example text;
