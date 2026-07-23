SET ROLE postgres;
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS ai_automation jsonb
  DEFAULT '{"followupEmail":true,"whatsappMissedCall":true,"summarizeLeads":true,"summarizeInbox":true,"suggestBestAction":true,"suggestFollowupTime":true,"propertyDescriptions":true,"socialMediaCaptions":false}'::jsonb;
