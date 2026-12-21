CREATE TABLE IF NOT EXISTS chat_reports (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  instance TEXT NOT NULL,
  reporter INTEGER NOT NULL,
  target INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  reason TEXT NOT NULL,
  evidence TEXT NOT NULL,
  created INTEGER NOT NULL,
  resolution TEXT,
  resolved INTEGER,
  UNIQUE(instance, reporter, target, seq)
);
CREATE INDEX IF NOT EXISTS report_queue ON chat_reports(resolution, created);
CREATE INDEX IF NOT EXISTS report_expiry ON chat_reports(created);
