-- Migration: switch media library storage metadata from Cloudflare R2 to ImageKit
-- Safe & additive: preserves existing media_assets rows and keeps r2_key as unique filename/path key.

ALTER TABLE media_assets ADD COLUMN imagekit_file_id TEXT;
ALTER TABLE media_assets ADD COLUMN url TEXT;
ALTER TABLE media_assets ADD COLUMN provider TEXT NOT NULL DEFAULT 'imagekit';

CREATE INDEX IF NOT EXISTS idx_media_assets_imagekit_file_id ON media_assets (imagekit_file_id);
