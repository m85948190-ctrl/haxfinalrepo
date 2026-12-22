CREATE TABLE IF NOT EXISTS haxbro_chatgpt_apps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  files JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS haxbro_chatgpt_apps_user_created_idx
  ON haxbro_chatgpt_apps (user_id, created_at DESC);