SET ROLE postgres;
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS notification_settings jsonb
  DEFAULT '{"channels":{"inApp":true,"email":true,"whatsapp":false,"browser":true}}'::jsonb;
