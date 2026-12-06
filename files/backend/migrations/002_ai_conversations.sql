-- Phase 5.3: account-scoped AI conversation history.
CREATE TABLE IF NOT EXISTS ccfs_ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES ccfs_users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New conversation',
  provider text NOT NULL,
  messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  revision bigint NOT NULL DEFAULT 0 CHECK (revision >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ccfs_ai_messages_array CHECK (jsonb_typeof(messages) = 'array')
);
CREATE INDEX IF NOT EXISTS ccfs_ai_conversations_user_updated ON ccfs_ai_conversations(user_id, updated_at DESC);
ALTER TABLE ccfs_ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ccfs_ai_conversations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ai_conversations_scope ON ccfs_ai_conversations;
CREATE POLICY ai_conversations_scope ON ccfs_ai_conversations
  USING (user_id = nullif(current_setting('app.user_id', true), '')::uuid)
  WITH CHECK (user_id = nullif(current_setting('app.user_id', true), '')::uuid);
-- The runtime role is intentionally not a migration/table owner.
-- If your runtime role is ccfs_runtime, grant it access with the migration owner.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ccfs_runtime') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ccfs_ai_conversations TO ccfs_runtime;
  END IF;
END $$;
