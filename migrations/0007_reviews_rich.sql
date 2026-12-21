-- Migration 0007: Rich guest reviews with star rating, optional image/screenshot, highlight flag, channel, and source language.
ALTER TABLE reviews ADD COLUMN rating INTEGER NOT NULL DEFAULT 5;
ALTER TABLE reviews ADD COLUMN image_url TEXT;
ALTER TABLE reviews ADD COLUMN is_highlight INTEGER NOT NULL DEFAULT 0;
ALTER TABLE reviews ADD COLUMN channel TEXT;
ALTER TABLE reviews ADD COLUMN source_lang TEXT;
