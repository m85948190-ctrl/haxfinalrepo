DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='haxbro_agent_response_cache' AND column_name='user_id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='haxbro_agent_response_cache' AND column_name='agent_owner_uuid'
  ) THEN
    ALTER TABLE haxbro_agent_response_cache RENAME COLUMN user_id TO agent_owner_uuid;
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='haxbro_agent_response_cache' AND column_name='agent_user_id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='haxbro_agent_response_cache' AND column_name='agent_owner_uuid'
  ) THEN
    ALTER TABLE haxbro_agent_response_cache RENAME COLUMN agent_user_id TO agent_owner_uuid;
  END IF;
END $$;
