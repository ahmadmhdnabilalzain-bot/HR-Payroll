-- Sign-in throttle counters in the database, so the limits hold across
-- API instances and restarts (security review 2, open item "per
-- process"). One row per counter; the keys carry no company, so the
-- table is global like `users` and `sessions` (no row level security;
-- it holds one-way digests and network addresses, never an email).
--
--   kind       the counter family: ip-rate, ip-fail, ip-signup, acct,
--              pair, or coarse (the shared overflow buckets)
--   start_ms   window start, or for a pair the last counted attempt
--   span_ms    window length
--   n          count in the window (for a pair, attempts made)
--   max_n      the limit the row counts against (for eviction)
--   until_ms   a pair's delay: nothing is let through before this
--
-- The runtime role may read, add and change rows. It has no DELETE
-- (see delete-grants test): making room, forgetting a pair and the
-- purge run through the definer functions below.
CREATE TABLE throttle_counters (
  kind text NOT NULL CHECK (length(kind) <= 20),
  key text NOT NULL CHECK (length(key) <= 200),
  start_ms bigint NOT NULL,
  span_ms bigint NOT NULL CHECK (span_ms > 0),
  n integer NOT NULL CHECK (n >= 0),
  max_n bigint NOT NULL,
  until_ms bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (kind, key)
);

GRANT SELECT, INSERT, UPDATE ON throttle_counters TO payroll_app;

-- Makes room for one new key of a kind, as the in-memory tables did:
-- below the bound, true; else expired rows go; else (when `p_evict`)
-- the oldest row that is not hot goes. Hot rows (a delay running, or
-- a count at or near its limit inside its window) are never evicted,
-- so a flood of new keys cannot reset anyone's count. False when
-- there is still no room: the caller falls back to a shared bucket.
CREATE FUNCTION throttle_make_room(p_kind text, p_now bigint,
  p_max integer, p_evict boolean)
  RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path FROM CURRENT
  AS $$
  DECLARE
    c integer;
  BEGIN
    SELECT count(*) INTO c FROM throttle_counters WHERE kind = p_kind;
    IF c < p_max THEN RETURN true; END IF;
    -- Rows another request holds are skipped, never waited for.
    DELETE FROM throttle_counters t
    WHERE (t.kind, t.key) IN (
      SELECT x.kind, x.key FROM throttle_counters x
      WHERE x.kind = p_kind AND p_now - x.start_ms >= x.span_ms
        AND x.until_ms <= p_now FOR UPDATE SKIP LOCKED);
    SELECT count(*) INTO c FROM throttle_counters WHERE kind = p_kind;
    IF c < p_max THEN RETURN true; END IF;
    IF p_evict THEN
      DELETE FROM throttle_counters t
      WHERE (t.kind, t.key) = (
        SELECT x.kind, x.key FROM throttle_counters x
        WHERE x.kind = p_kind AND x.until_ms <= p_now
          AND NOT (p_now - x.start_ms < x.span_ms
            AND x.n >= x.max_n - 1)
        ORDER BY x.start_ms LIMIT 1 FOR UPDATE SKIP LOCKED);
      SELECT count(*) INTO c FROM throttle_counters WHERE kind = p_kind;
    END IF;
    RETURN c < p_max;
  END
  $$;

-- A right password forgets the guesses from that address.
CREATE FUNCTION throttle_forget(p_kind text, p_key text)
  RETURNS void
  LANGUAGE sql VOLATILE SECURITY DEFINER
  SET search_path FROM CURRENT
  AS $$ DELETE FROM throttle_counters WHERE kind = p_kind AND key = p_key $$;

-- The job: rows whose window and delay are over, and sessions that
-- ended more than a day ago (the runtime role cannot delete either).
CREATE FUNCTION purge_throttle(p_now_ms bigint, p_now timestamptz)
  RETURNS TABLE (counters integer, sessions integer)
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path FROM CURRENT
  AS $$
  DECLARE
    c integer;
    s integer;
  BEGIN
    DELETE FROM throttle_counters
    WHERE start_ms + span_ms <= p_now_ms AND until_ms <= p_now_ms;
    GET DIAGNOSTICS c = ROW_COUNT;
    DELETE FROM sessions WHERE expires_at < p_now - interval '1 day';
    GET DIAGNOSTICS s = ROW_COUNT;
    RETURN QUERY SELECT c, s;
  END
  $$;

REVOKE ALL ON FUNCTION throttle_make_room(text, bigint, integer, boolean)
  FROM PUBLIC;
REVOKE ALL ON FUNCTION throttle_forget(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION purge_throttle(bigint, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION throttle_make_room(text, bigint, integer,
  boolean) TO payroll_app;
GRANT EXECUTE ON FUNCTION throttle_forget(text, text) TO payroll_app;
GRANT EXECUTE ON FUNCTION purge_throttle(bigint, timestamptz)
  TO payroll_app;
