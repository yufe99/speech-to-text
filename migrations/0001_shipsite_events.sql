-- Additive measurement store. Cleanup, if ever authorized, is a separate operation.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at ON shipsite_events(occurred_at);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_name ON shipsite_events(name);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_sid ON shipsite_events(sid);
