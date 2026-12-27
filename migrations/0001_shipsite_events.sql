-- Additive schema for Shipsite site events (shipsite_events).
-- Table and indexes only: no DROP, no TRIGGER, no cleanup, no seed rows.
-- 90-day retention cleanup is a separate, explicitly authorized operation.

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_name_occurred_at
  ON shipsite_events (name, occurred_at);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_sid
  ON shipsite_events (sid);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at
  ON shipsite_events (occurred_at);
