-- CSRF synchronizer values must be stable across browser tabs. The previous value
-- was stored hashed; keep it as the migration seed for existing sessions and
-- store the current non-authenticating CSRF token separately going forward.
CREATE TABLE sessions_v2 (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  csrf_hash TEXT NOT NULL,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  revoked_at TEXT
);

INSERT INTO sessions_v2 (id, user_id, organization_id, token_hash, csrf_hash, csrf_token, expires_at, created_at, revoked_at)
SELECT id, user_id, organization_id, token_hash, csrf_hash, csrf_hash, expires_at, created_at, revoked_at
  FROM sessions;

DROP TABLE sessions;
ALTER TABLE sessions_v2 RENAME TO sessions;
CREATE INDEX sessions_user_expiry_idx ON sessions(user_id, expires_at);

PRAGMA user_version = 2;
