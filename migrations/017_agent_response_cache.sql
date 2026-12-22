CREATE TABLE IF NOT EXISTS haxbro_agent_response_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_owner_uuid UUID NOT NULL REFERENCES haxbro_users(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'HAxBRO',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS haxbro_agent_cache_user_created_idx ON haxbro_agent_response_cache(agent_owner_uuid, created_at DESC);