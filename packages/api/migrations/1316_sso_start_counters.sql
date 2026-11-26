-- Re-review R2: SSO starts are counted per bucket: anonymous login
-- starts per client address (a SHA-256 of it, never the address) and
-- signed-in link starts per user, plus one service-wide ceiling for
-- login starts only. Global table (starts have no company), like
-- sso_states; payroll_app reads and upserts, never deletes (the purge
-- job removes old windows).
CREATE TABLE sso_start_counters (
  bucket text NOT NULL,
  window_start bigint NOT NULL,
  count integer NOT NULL CHECK (count >= 1),
  PRIMARY KEY (bucket, window_start)
);
GRANT SELECT, INSERT, UPDATE ON sso_start_counters TO payroll_app;
