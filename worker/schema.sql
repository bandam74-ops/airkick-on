-- AIRKICK ON membership schema (Cloudflare D1 / SQLite)
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  password_salt TEXT    NOT NULL,
  name          TEXT    NOT NULL,
  member_type   TEXT    NOT NULL CHECK (member_type IN ('dojang', 'master')),
  org_name      TEXT    NOT NULL DEFAULT '',
  country       TEXT    NOT NULL DEFAULT '',
  status        TEXT    NOT NULL DEFAULT 'active',  -- active | pending | suspended
  role          TEXT    NOT NULL DEFAULT 'member',  -- member | admin
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT    PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- Failed-login counter used for simple brute-force protection
CREATE TABLE IF NOT EXISTS login_attempts (
  key          TEXT    PRIMARY KEY,
  count        INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_created ON users(created_at);
