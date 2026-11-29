-- Tenant configuration, step 6 of 10. Brand assets (the logo, light and
-- dark) sit in the existing files store, attached as `brand:<id>`.
--
-- The kind of a file is the prefix of `attached_to`, and the check from
-- migration 070 (`^[a-z-]+:[0-9a-f-]{36}$`) already accepts any lower
-- case kind, so `brand` needs no wider pattern. What a brand asset needs
-- is a narrower file: a PNG or JPEG of at most 1 MB (a logo is not a
-- document, and a vector image could carry script). Rows that are not
-- brand assets are not touched, and none is brand today.

ALTER TABLE files ADD CONSTRAINT files_brand_asset CHECK (
  attached_to IS NULL OR attached_to NOT LIKE 'brand:%'
  OR (mime IN ('image/png', 'image/jpeg') AND size <= 1048576));
