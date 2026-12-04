-- D1 schema for the waitlist Worker
CREATE TABLE IF NOT EXISTS waitlist (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  email      TEXT NOT NULL UNIQUE,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Bot audit requests (one row per request; the same email may ask more than once)
CREATE TABLE IF NOT EXISTS audit_requests (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  email      TEXT NOT NULL,
  site       TEXT,
  host       TEXT,
  note       TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
