-- Records are kept (LEDGER 24ak): what used to be deleted is moved to an
-- archive table that the same roles can still read.
--
-- 1. Work-from-home samples and pauses move to `*_archive` tables, by one
--    function that runs as the table owner. The runtime role loses its
--    DELETE grants. The cutoff is bounded by the database clock and the
--    company's own retention, so a caller cannot move recent rows.
-- 2. Unclaimed uploads are marked in `files_quarantine` (the file row
--    stays, as 070 promises) and a claim of a marked file is refused.
--    The sweep moves the blob to an archive key.
-- 3. The two purge functions take the caller's time as an upper bound
--    only: they never act on a time later than the database's own.
-- 4. `list_company_ids()` lets the jobs list companies without a role
--    that bypasses row-level security.

-- 1. Archive tables: the live columns, who moved them and why.
CREATE TABLE wfh_activity_minutes_archive
  (LIKE wfh_activity_minutes INCLUDING DEFAULTS);
CREATE TABLE wfh_location_samples_archive
  (LIKE wfh_location_samples INCLUDING DEFAULTS);
CREATE TABLE wfh_pauses_archive (LIKE wfh_pauses INCLUDING DEFAULTS);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['wfh_activity_minutes_archive',
    'wfh_location_samples_archive', 'wfh_pauses_archive'] LOOP
    EXECUTE format('ALTER TABLE %I ADD COLUMN archived_at timestamptz
      NOT NULL DEFAULT clock_timestamp()', t);
    EXECUTE format('ALTER TABLE %I ADD COLUMN reason text NOT NULL
      CHECK (reason IN (''retention'', ''withdrawal''))', t);
    EXECUTE format('ALTER TABLE %I ADD FOREIGN KEY (company_id)
      REFERENCES companies (id)', t);
    EXECUTE format('CREATE INDEX %I ON %I (company_id, employee_id)',
      t || '_employee', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I
      USING (company_id = app_company_id())
      WITH CHECK (company_id = app_company_id())', t || '_tenant', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE OR DELETE ON %I
      FOR EACH ROW EXECUTE FUNCTION ledger_append_only()',
      t || '_append_only', t);
    EXECUTE format('GRANT SELECT ON %I TO payroll_app', t);
  END LOOP;
END
$$;

REVOKE DELETE ON wfh_activity_minutes, wfh_location_samples, wfh_pauses
  FROM payroll_app;

-- Moves the current company's samples and pauses to the archive. With a
-- reason of 'retention' it moves what is older than `p_cutoff`, never
-- newer than the company's retention before the database's own time;
-- with 'withdrawal' it moves everything of one employee.
CREATE FUNCTION archive_wfh_data(p_employee uuid, p_cutoff timestamptz,
  p_reason text)
  RETURNS TABLE (activity integer, locations integer, pauses integer)
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path FROM CURRENT
  AS $$
  DECLARE
    co uuid := app_company_id();
    cut timestamptz;
    days integer;
    a integer;
    l integer;
    p integer;
  BEGIN
    IF co IS NULL THEN
      RAISE EXCEPTION 'archive_wfh_data needs a company';
    END IF;
    IF p_reason = 'retention' THEN
      SELECT coalesce(
        (SELECT s.retention_days FROM wfh_settings s
         WHERE s.company_id = co),
        (SELECT n.retention_days FROM wfh_notices n
         WHERE n.company_id = co ORDER BY n.version DESC LIMIT 1))
      INTO days;
      IF days IS NULL THEN
        RETURN QUERY SELECT 0, 0, 0;
        RETURN;
      END IF;
      cut := LEAST(p_cutoff, clock_timestamp() - days * interval '1 day');
    ELSIF p_reason = 'withdrawal' AND p_employee IS NOT NULL THEN
      cut := 'infinity';
    ELSE
      RAISE EXCEPTION 'archive_wfh_data: unknown reason';
    END IF;

    WITH m AS (
      DELETE FROM wfh_activity_minutes
      WHERE company_id = co AND at < cut
        AND (p_employee IS NULL OR employee_id = p_employee)
      RETURNING *)
    INSERT INTO wfh_activity_minutes_archive (company_id, employee_id,
      attendance_id, at, active, category, reason)
    SELECT company_id, employee_id, attendance_id, at, active, category,
      p_reason FROM m;
    GET DIAGNOSTICS a = ROW_COUNT;

    WITH m AS (
      DELETE FROM wfh_location_samples
      WHERE company_id = co AND at < cut
        AND (p_employee IS NULL OR employee_id = p_employee)
      RETURNING *)
    INSERT INTO wfh_location_samples_archive (id, company_id, employee_id,
      attendance_id, at, lat_e3, lng_e3, source, reason)
    SELECT id, company_id, employee_id, attendance_id, at, lat_e3, lng_e3,
      source, p_reason FROM m;
    GET DIAGNOSTICS l = ROW_COUNT;

    WITH m AS (
      DELETE FROM wfh_pauses
      WHERE company_id = co AND coalesce(ended_at, started_at) < cut
        AND (p_employee IS NULL OR employee_id = p_employee)
      RETURNING *)
    INSERT INTO wfh_pauses_archive (id, company_id, employee_id,
      attendance_id, started_at, ended_at, reason)
    SELECT id, company_id, employee_id, attendance_id, started_at,
      ended_at, p_reason FROM m;
    GET DIAGNOSTICS p = ROW_COUNT;

    RETURN QUERY SELECT a, l, p;
  END
  $$;
REVOKE ALL ON FUNCTION archive_wfh_data(uuid, timestamptz, text)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION archive_wfh_data(uuid, timestamptz, text)
  TO payroll_app;

-- 2. Unclaimed uploads: a marker, never a delete.
CREATE TABLE files_quarantine (
  company_id uuid NOT NULL REFERENCES companies (id),
  file_id uuid NOT NULL,
  archive_key text NOT NULL,
  quarantined_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  reason text NOT NULL CHECK (reason IN ('unclaimed')),
  PRIMARY KEY (company_id, file_id),
  FOREIGN KEY (company_id, file_id) REFERENCES files (company_id, id)
);
ALTER TABLE files_quarantine ENABLE ROW LEVEL SECURITY;
ALTER TABLE files_quarantine FORCE ROW LEVEL SECURITY;
CREATE POLICY files_quarantine_tenant ON files_quarantine
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE TRIGGER files_quarantine_append_only
  BEFORE UPDATE OR DELETE ON files_quarantine
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();
GRANT SELECT ON files_quarantine TO payroll_app;

CREATE OR REPLACE FUNCTION files_attach_once() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.attached_to IS NOT NULL OR NEW.attached_to IS NULL OR
     (to_jsonb(NEW) - 'attached_to') <> (to_jsonb(OLD) - 'attached_to')
  THEN
    RAISE EXCEPTION 'files.attached_to is write-once';
  END IF;
  IF EXISTS (SELECT 1 FROM files_quarantine q
    WHERE q.company_id = OLD.company_id AND q.file_id = OLD.id) THEN
    RAISE EXCEPTION 'a quarantined file cannot be claimed';
  END IF;
  RETURN NEW;
END $$;

-- 3. The purge functions never act on a time later than the database's.
CREATE OR REPLACE FUNCTION purge_channel_state(p_now timestamptz)
  RETURNS TABLE (states integer, counters integer)
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path FROM CURRENT
  AS $$
  DECLARE
    prev text := coalesce(current_setting('app.company_id', true), '');
    now_t timestamptz := LEAST(p_now, clock_timestamp());
    s integer;
    r integer;
  BEGIN
    PERFORM set_config('app.company_id', '', true);
    -- States live 10 minutes; a day's grace keeps them for support.
    DELETE FROM sso_states WHERE expires_at < now_t - interval '1 day';
    GET DIAGNOSTICS s = ROW_COUNT;
    -- The longest window is one day; two days of counters are kept.
    DELETE FROM rate_counters
    WHERE window_start < extract(epoch FROM now_t)::bigint - 2 * 86400;
    GET DIAGNOSTICS r = ROW_COUNT;
    PERFORM set_config('app.company_id', prev, true);
    RETURN QUERY SELECT s, r;
  END
  $$;

CREATE OR REPLACE FUNCTION purge_throttle(p_now_ms bigint, p_now timestamptz)
  RETURNS TABLE (counters integer, sessions integer)
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path FROM CURRENT
  AS $$
  DECLARE
    now_t timestamptz := LEAST(p_now, clock_timestamp());
    now_ms bigint := LEAST(p_now_ms,
      (extract(epoch FROM clock_timestamp()) * 1000)::bigint);
    c integer;
    s integer;
  BEGIN
    DELETE FROM throttle_counters
    WHERE start_ms + span_ms <= now_ms AND until_ms <= now_ms;
    GET DIAGNOSTICS c = ROW_COUNT;
    WITH moved AS (
      DELETE FROM sessions WHERE expires_at < now_t RETURNING *)
    INSERT INTO sessions_archive (token_hash, user_id, mfa, expires_at,
      created_at, auth_method, sso_org, mfa_at, archived_at)
    SELECT token_hash, user_id, mfa, expires_at, created_at, auth_method,
      sso_org, mfa_at, now_t FROM moved;
    GET DIAGNOSTICS s = ROW_COUNT;
    RETURN QUERY SELECT c, s;
  END
  $$;

-- 4. Company ids for the jobs, with no role that bypasses row-level
--    security: the owner's scan policy (the 1303 pattern) and a function
--    that runs as the owner with no company set.
DO $$
BEGIN
  EXECUTE format('CREATE POLICY companies_job_scan ON companies
    FOR SELECT USING (app_company_id() IS NULL AND current_user = %L)',
    current_user);
END
$$;

CREATE FUNCTION list_company_ids() RETURNS SETOF uuid
  LANGUAGE plpgsql STABLE SECURITY DEFINER
  SET search_path FROM CURRENT
  AS $$
  DECLARE
    prev text := coalesce(current_setting('app.company_id', true), '');
  BEGIN
    PERFORM set_config('app.company_id', '', true);
    RETURN QUERY SELECT c.id FROM companies c ORDER BY c.id;
    PERFORM set_config('app.company_id', prev, true);
  END
  $$;
REVOKE ALL ON FUNCTION list_company_ids() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION list_company_ids() TO payroll_app;
