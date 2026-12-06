-- Phase 5.4.1: per-account permission switches. No retrieval permission is implemented here.
CREATE TABLE IF NOT EXISTS ccfs_ai_knowledge_permissions (
  user_id uuid PRIMARY KEY REFERENCES ccfs_users(id) ON DELETE CASCADE,
  permissions jsonb NOT NULL DEFAULT '{"tasks":false,"notes":false,"configs":false,"topologies":false}'::jsonb,
  revision bigint NOT NULL DEFAULT 0 CHECK (revision >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ccfs_ai_permissions_object CHECK (jsonb_typeof(permissions)='object')
);
ALTER TABLE ccfs_ai_knowledge_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ccfs_ai_knowledge_permissions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ai_knowledge_permissions_scope ON ccfs_ai_knowledge_permissions;
CREATE POLICY ai_knowledge_permissions_scope ON ccfs_ai_knowledge_permissions
  USING (user_id = nullif(current_setting('app.user_id',true),'')::uuid)
  WITH CHECK (user_id = nullif(current_setting('app.user_id',true),'')::uuid);
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='ccfs_runtime') THEN
  GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE ccfs_ai_knowledge_permissions TO ccfs_runtime;
 END IF;
END $$;
