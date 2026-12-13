-- Adds admin role (run once on databases created before the admin screen)
ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'member';
CREATE INDEX IF NOT EXISTS idx_users_created ON users(created_at);
