-- Recent MFA (security review item 11) and the session archive (LEDGER
-- 24ai, owner ruling 24ak: records are never deleted).
--
-- 1. `mfa_at`: when the session last passed a code check. A route can
--    ask for a code newer than a window (RouteDef.recentMfa); a session
--    made with a code, or stepped up, has it set. Existing sessions
--    that hold MFA take their start time.
ALTER TABLE sessions ADD COLUMN mfa_at timestamptz;
UPDATE sessions SET mfa_at = created_at WHERE mfa;
ALTER TABLE sessions ADD CONSTRAINT sessions_mfa_at_with_mfa
  CHECK (mfa_at IS NULL OR mfa);

-- 2. An ended session is a record of a sign-in: it moves to
--    `sessions_archive` (same columns, global like `sessions`, no RLS,
--    read only for the runtime role, never deleted) and leaves the live
--    table so lookups stay small. The job calls `purge_throttle`.
CREATE TABLE sessions_archive (LIKE sessions INCLUDING DEFAULTS
  INCLUDING CONSTRAINTS);
ALTER TABLE sessions_archive ADD PRIMARY KEY (token_hash);
ALTER TABLE sessions_archive ADD FOREIGN KEY (user_id)
  REFERENCES users (id);
ALTER TABLE sessions_archive ADD COLUMN archived_at timestamptz
  NOT NULL DEFAULT now();
GRANT SELECT ON sessions_archive TO payroll_app;

-- Archive rows may not change or go.
CREATE FUNCTION sessions_archive_append_only() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'an archived session is never changed or removed';
END $$;
CREATE TRIGGER sessions_archive_append_only
  BEFORE UPDATE OR DELETE ON sessions_archive
  FOR EACH ROW EXECUTE FUNCTION sessions_archive_append_only();

-- 3. The job: spent counters are working state and are cleared; ended
--    sessions are moved (the count is rows moved), never deleted.
DROP FUNCTION purge_throttle(bigint, timestamptz);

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
    WITH moved AS (
      DELETE FROM sessions WHERE expires_at < p_now RETURNING *)
    INSERT INTO sessions_archive (token_hash, user_id, mfa, expires_at,
      created_at, auth_method, sso_org, mfa_at, archived_at)
    SELECT token_hash, user_id, mfa, expires_at, created_at, auth_method,
      sso_org, mfa_at, p_now FROM moved;
    GET DIAGNOSTICS s = ROW_COUNT;
    RETURN QUERY SELECT c, s;
  END
  $$;

REVOKE ALL ON FUNCTION purge_throttle(bigint, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION purge_throttle(bigint, timestamptz)
  TO payroll_app;
