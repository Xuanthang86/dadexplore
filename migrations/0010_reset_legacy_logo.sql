-- Migration 0010: Remove legacy dark-square logo URL and clean up duplicate Kosmo press review rows.
DELETE FROM site_settings
WHERE key = 'logo_url'
  AND LOWER(value) LIKE '%dadlogo_6216b8b7%';

UPDATE reviews
SET image_url = '/assets/aistudio/b_o_malaysia_b04f872b.jfif'
WHERE id = 'press-kosmo-2025'
  AND LOWER(COALESCE(image_url, '')) LIKE '%ccd0fbc7%';

DELETE FROM reviews
WHERE id != 'press-kosmo-2025'
  AND EXISTS (SELECT 1 FROM reviews WHERE id = 'press-kosmo-2025')
  AND (
    LOWER(COALESCE(image_url, '')) LIKE '%ccd0fbc7%'
    OR LOWER(COALESCE(image_url, '')) LIKE '%b_o_malaysia%'
    OR (
      LOWER(TRIM(COALESCE(name, ''))) IN ('gia đình', 'gia dinh')
      AND LOWER(COALESCE(country, '')) LIKE '%malaysia%'
      AND category = 'City Tours'
      AND (channel IS NULL OR channel = '' OR LOWER(channel) LIKE '%whatsapp%')
    )
  );
