CREATE TABLE IF NOT EXISTS live_lobbies (
  code TEXT PRIMARY KEY,
  version INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  players INTEGER NOT NULL,
  lab INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS live_freshness ON live_lobbies(updated);
