-- Plan 10 follow-up: succession candidates (readiness and notes about
-- people) are sealed with the company key in candidates_enc. The old
-- jsonb column stays for rows written before this migration (none in
-- any real database) and is no longer written.

ALTER TABLE succession_plans ADD COLUMN candidates_enc text;
ALTER TABLE succession_plans ALTER COLUMN candidates DROP NOT NULL;
