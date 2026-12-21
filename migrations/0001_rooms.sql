CREATE TABLE IF NOT EXISTS exchange_rooms (
  code TEXT PRIMARY KEY,
  state TEXT NOT NULL,
  version INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS exchange_freshness ON exchange_rooms(updated);
