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
  grade         TEXT    NOT NULL DEFAULT 'premium', -- premium | ambassador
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

-- Member grades, dojang homepages, uploaded images, inquiries, videos

CREATE TABLE IF NOT EXISTS sites (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  slug       TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  published  INTEGER NOT NULL DEFAULT 0,
  data       TEXT    NOT NULL DEFAULT '{}',   -- JSON: homepage content
  updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS images (
  key          TEXT    PRIMARY KEY,           -- KV key, served at /img/<key>
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content_type TEXT    NOT NULL,
  size         INTEGER NOT NULL,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_images_user ON images(user_id);

CREATE TABLE IF NOT EXISTS inquiries (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- dojang owner
  name       TEXT    NOT NULL,
  phone      TEXT    NOT NULL,
  message    TEXT    NOT NULL DEFAULT '',
  is_read    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_inquiries_user ON inquiries(user_id, created_at);

CREATE TABLE IF NOT EXISTS videos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT    NOT NULL,
  description TEXT    NOT NULL DEFAULT '',
  youtube_id  TEXT    NOT NULL,
  access      TEXT    NOT NULL DEFAULT 'public',  -- public (page 2) | premium | ambassador (page 3)
  sort        INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
