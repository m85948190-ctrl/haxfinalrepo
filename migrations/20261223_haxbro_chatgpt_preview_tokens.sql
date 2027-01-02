ALTER TABLE haxbro_chatgpt_apps
  ADD COLUMN IF NOT EXISTS preview_token_hash text,
  ADD COLUMN IF NOT EXISTS preview_expires_at timestamptz;

CREATE INDEX IF NOT EXISTS haxbro_chatgpt_apps_preview_token_idx
  ON haxbro_chatgpt_apps (preview_token_hash)
  WHERE preview_token_hash IS NOT NULL;
