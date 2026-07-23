SET ROLE postgres;
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS ai_personality jsonb
  DEFAULT '{"communicationStyle":75,"messageLength":50,"emojiUsage":25,"salesStyle":30,"urgency":40}'::jsonb;
