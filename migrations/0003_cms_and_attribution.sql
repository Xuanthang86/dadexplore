-- Migration 0003: Structured CMS tables, attribution, idempotency, archive flag, and SEO slug redirects.
-- Does NOT modify existing 0001_init.sql or 0002_seed.sql.
-- Note: SQLite ALTER TABLE requires constant defaults.

-- 1. Bookings enhancements (ad attribution, idempotency, soft archive)
ALTER TABLE bookings ADD COLUMN attribution_json TEXT;
ALTER TABLE bookings ADD COLUMN idempotency_key TEXT;
ALTER TABLE bookings ADD COLUMN archived_at TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_idempotency
  ON bookings(idempotency_key)
  WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bookings_travel_date ON bookings(travel_date);
CREATE INDEX IF NOT EXISTS idx_bookings_service_type ON bookings(service_type);
CREATE INDEX IF NOT EXISTS idx_bookings_assigned_to ON bookings(assigned_to);
CREATE INDEX IF NOT EXISTS idx_bookings_archived_at ON bookings(archived_at);

-- 2. Newsletter source tracking
ALTER TABLE newsletter_subscribers ADD COLUMN source TEXT DEFAULT 'footer';

-- 3. Media categorization
ALTER TABLE media_assets ADD COLUMN category TEXT DEFAULT 'general';

-- 4. Tours CMS table (preserves complete EN/VI Tour structure + SEO + pricing metadata)
CREATE TABLE IF NOT EXISTS tours (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  name_vi TEXT NOT NULL,
  summary TEXT NOT NULL,
  summary_vi TEXT NOT NULL,
  duration_en TEXT NOT NULL,
  duration_vi TEXT NOT NULL,
  stops_json TEXT NOT NULL DEFAULT '[]',
  stops_vi_json TEXT NOT NULL DEFAULT '[]',
  itinerary_json TEXT NOT NULL DEFAULT '[]',
  itinerary_vi_json TEXT NOT NULL DEFAULT '[]',
  included_json TEXT NOT NULL DEFAULT '[]',
  included_vi_json TEXT NOT NULL DEFAULT '[]',
  excluded_json TEXT NOT NULL DEFAULT '[]',
  excluded_vi_json TEXT NOT NULL DEFAULT '[]',
  optional_services_json TEXT NOT NULL DEFAULT '[]',
  optional_services_vi_json TEXT NOT NULL DEFAULT '[]',
  pickup_en TEXT,
  pickup_vi TEXT,
  image TEXT NOT NULL,
  image_alt TEXT,
  gallery_json TEXT NOT NULL DEFAULT '[]',
  pricing_json TEXT NOT NULL DEFAULT '{"mode":"contact","unit":"per_person","needsConfirmation":true}',
  seo_json TEXT NOT NULL DEFAULT '{}',
  featured INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tours_active_sort ON tours(active, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_tours_category ON tours(category);

-- 5. Vehicles CMS table
CREATE TABLE IF NOT EXISTS vehicles (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_vi TEXT NOT NULL,
  seats INTEGER NOT NULL DEFAULT 4,
  passengers_label TEXT NOT NULL,
  passengers_label_vi TEXT NOT NULL,
  luggage_en TEXT NOT NULL,
  luggage_vi TEXT NOT NULL,
  examples_en TEXT,
  examples_vi TEXT,
  image TEXT NOT NULL,
  image_alt TEXT,
  service_areas_en_json TEXT NOT NULL DEFAULT '[]',
  service_areas_vi_json TEXT NOT NULL DEFAULT '[]',
  features_en_json TEXT NOT NULL DEFAULT '[]',
  features_vi_json TEXT NOT NULL DEFAULT '[]',
  pricing_json TEXT NOT NULL DEFAULT '{"mode":"contact","unit":"per_vehicle","needsConfirmation":true}',
  seo_json TEXT NOT NULL DEFAULT '{}',
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 6. Destinations / Central Regions CMS table
CREATE TABLE IF NOT EXISTS destinations (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_vi TEXT NOT NULL,
  subtitle_en TEXT,
  subtitle_vi TEXT,
  description_en TEXT NOT NULL,
  description_vi TEXT NOT NULL,
  highlights_json TEXT NOT NULL DEFAULT '[]',
  image TEXT NOT NULL,
  image_alt TEXT,
  image_alt_vi TEXT,
  related_tour_slug TEXT,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 7. Blog / Travel Guides CMS table
CREATE TABLE IF NOT EXISTS blogs (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  excerpt_en TEXT NOT NULL,
  excerpt_vi TEXT NOT NULL,
  content_en TEXT NOT NULL,
  content_vi TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Travel Guide',
  cover_image TEXT,
  cover_alt TEXT,
  author TEXT NOT NULL DEFAULT 'DAD Explore Team',
  seo_json TEXT NOT NULL DEFAULT '{}',
  published INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_blogs_published ON blogs(published, published_at DESC);

-- 8. Press & Media CMS table
CREATE TABLE IF NOT EXISTS press_media (
  id TEXT PRIMARY KEY,
  outlet TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  summary_en TEXT,
  summary_vi TEXT,
  url TEXT,
  image TEXT,
  published_date TEXT,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 9. SEO Slug Redirects (301 redirects when tour/blog slug changes)
CREATE TABLE IF NOT EXISTS slug_redirects (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('tour', 'blog', 'destination')),
  old_slug TEXT NOT NULL,
  new_slug TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(entity_type, old_slug)
);
