ALTER TABLE live_lobbies ADD COLUMN quick INTEGER NOT NULL DEFAULT 0;
-- Daily totals only. Nothing here identifies a player, a device or a room.
CREATE TABLE IF NOT EXISTS tallies (
  day TEXT NOT NULL,
  name TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, name)
);
