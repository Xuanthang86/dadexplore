-- Migration 0008: First-party privacy-safe website analytics and visit counters (no raw IP or PII stored).
CREATE TABLE IF NOT EXISTS site_visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL DEFAULT 'page_view',
  path TEXT NOT NULL DEFAULT '/',
  label TEXT,
  visitor_hash TEXT NOT NULL,
  device TEXT NOT NULL DEFAULT 'desktop',
  country TEXT NOT NULL DEFAULT 'UNKNOWN',
  referrer_host TEXT NOT NULL DEFAULT 'direct',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  lang TEXT NOT NULL DEFAULT 'en',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_site_visits_created_at ON site_visits(created_at);
CREATE INDEX IF NOT EXISTS idx_site_visits_event_created ON site_visits(event_type, created_at);
CREATE INDEX IF NOT EXISTS idx_site_visits_visitor_created ON site_visits(visitor_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_site_visits_path ON site_visits(path);
