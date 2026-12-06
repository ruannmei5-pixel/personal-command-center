CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS ccfs_users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE,
 password_salt text NOT NULL, password_hash text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT email_normalized CHECK (email = lower(email))
);
CREATE TABLE IF NOT EXISTS ccfs_sessions (
 token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES ccfs_users(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ccfs_session_expiry ON ccfs_sessions(expires_at);
CREATE TABLE IF NOT EXISTS ccfs_records (
 user_id uuid NOT NULL REFERENCES ccfs_users(id) ON DELETE CASCADE,
 collection text NOT NULL, record_id text NOT NULL, payload jsonb,
 version bigint NOT NULL CHECK (version>0), created_at timestamptz NOT NULL,
 updated_at timestamptz NOT NULL, deleted_at timestamptz,
 PRIMARY KEY(user_id,collection,record_id)
);
CREATE TABLE IF NOT EXISTS ccfs_changes (
 seq bigserial PRIMARY KEY, user_id uuid NOT NULL REFERENCES ccfs_users(id) ON DELETE CASCADE,
 collection text NOT NULL, record_id text NOT NULL, version bigint NOT NULL,
 at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ccfs_changes_user_seq ON ccfs_changes(user_id,seq);
CREATE TABLE IF NOT EXISTS ccfs_operations (
 user_id uuid NOT NULL REFERENCES ccfs_users(id) ON DELETE CASCADE,
 op_id uuid NOT NULL, response jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,op_id)
);
CREATE TABLE IF NOT EXISTS ccfs_conflicts (
 conflict_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES ccfs_users(id) ON DELETE CASCADE,
 collection text NOT NULL, record_id text NOT NULL,
 base_version bigint NOT NULL, remote_version bigint NOT NULL,
 local_payload jsonb, remote_payload jsonb,
 local_deleted boolean NOT NULL DEFAULT false, remote_deleted boolean NOT NULL DEFAULT false,
 status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved')),
 created_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz
);
CREATE INDEX IF NOT EXISTS ccfs_conflicts_user ON ccfs_conflicts(user_id,status);
-- Defense in depth: the API sets app.user_id within every user-owned transaction.
ALTER TABLE ccfs_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE ccfs_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ccfs_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ccfs_conflicts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ccfs_records FORCE ROW LEVEL SECURITY;
ALTER TABLE ccfs_changes FORCE ROW LEVEL SECURITY;
ALTER TABLE ccfs_operations FORCE ROW LEVEL SECURITY;
ALTER TABLE ccfs_conflicts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS records_scope ON ccfs_records;
CREATE POLICY records_scope ON ccfs_records USING(user_id = nullif(current_setting('app.user_id',true),'')::uuid) WITH CHECK(user_id = nullif(current_setting('app.user_id',true),'')::uuid);
DROP POLICY IF EXISTS changes_scope ON ccfs_changes;
CREATE POLICY changes_scope ON ccfs_changes USING(user_id = nullif(current_setting('app.user_id',true),'')::uuid) WITH CHECK(user_id = nullif(current_setting('app.user_id',true),'')::uuid);
DROP POLICY IF EXISTS operations_scope ON ccfs_operations;
CREATE POLICY operations_scope ON ccfs_operations USING(user_id = nullif(current_setting('app.user_id',true),'')::uuid) WITH CHECK(user_id = nullif(current_setting('app.user_id',true),'')::uuid);
DROP POLICY IF EXISTS conflicts_scope ON ccfs_conflicts;
CREATE POLICY conflicts_scope ON ccfs_conflicts USING(user_id = nullif(current_setting('app.user_id',true),'')::uuid) WITH CHECK(user_id = nullif(current_setting('app.user_id',true),'')::uuid);
