-- Plan 11 Task 8: report definitions, schedules and exports. Exports
-- are generated files (CSV, PDF, and Task 9's ZIP packs), so the
-- files table accepts those types and sizes up to the 100 MB product
-- cap; uploads keep Plan 7's 10 MiB limit in the API.

ALTER TABLE files DROP CONSTRAINT files_mime_check;
ALTER TABLE files ADD CONSTRAINT files_mime_check CHECK (mime IN
  ('application/pdf', 'image/png', 'image/jpeg', 'text/csv',
   'application/zip'));
ALTER TABLE files DROP CONSTRAINT files_size_check;
ALTER TABLE files ADD CONSTRAINT files_size_check
  CHECK (size BETWEEN 1 AND 104857600);

CREATE TABLE report_definitions (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  spec jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('active', 'archived')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (company_id, id)
);

CREATE TABLE report_schedules (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  definition_id uuid NOT NULL,
  cadence jsonb NOT NULL,
  format text NOT NULL CHECK (format IN ('csv', 'pdf')),
  active boolean NOT NULL,
  next_run_on date NOT NULL,
  paused_reason text CHECK (paused_reason IN ('creator-not-allowed',
    'definition-archived')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, definition_id)
    REFERENCES report_definitions (company_id, id)
);

CREATE TABLE report_exports (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  definition_id uuid NOT NULL,
  schedule_id uuid,
  run_on date NOT NULL,
  format text NOT NULL CHECK (format IN ('csv', 'pdf')),
  file_id uuid,
  row_count integer NOT NULL CHECK (row_count >= 0),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (schedule_id, run_on),
  FOREIGN KEY (company_id, definition_id)
    REFERENCES report_definitions (company_id, id)
);

ALTER TABLE report_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_definitions FORCE ROW LEVEL SECURITY;
ALTER TABLE report_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_schedules FORCE ROW LEVEL SECURITY;
ALTER TABLE report_exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_exports FORCE ROW LEVEL SECURITY;

CREATE POLICY report_definitions_tenant ON report_definitions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY report_schedules_tenant ON report_schedules
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY report_exports_tenant ON report_exports
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON report_definitions, report_schedules,
  report_exports TO payroll_app;

-- Ruling 15: the scheduled-export job enumerates due schedules across
-- companies through one function that returns ids only. It is owned by
-- payroll_jobs (NOLOGIN, BYPASSRLS), whose only table grant is SELECT
-- on report_schedules. A superuser creates the role when it is
-- missing (deploy/init-roles.sql in production; the migration role
-- must be a member of it to hand it the function).
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'payroll_jobs')
  THEN CREATE ROLE payroll_jobs NOLOGIN BYPASSRLS; END IF;
END $$;

CREATE FUNCTION due_report_schedules(p_today date)
  RETURNS TABLE (company_id uuid, schedule_id uuid)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path FROM CURRENT
  AS $$ SELECT s.company_id, s.id FROM report_schedules s
    WHERE s.active AND s.next_run_on <= p_today
    ORDER BY s.company_id, s.id $$;

-- A new owner needs CREATE on the schema for the hand-over only; it is
-- taken back at once, leaving USAGE.
GRANT SELECT ON report_schedules TO payroll_jobs;
DO $$ BEGIN
  EXECUTE format('GRANT USAGE, CREATE ON SCHEMA %I TO payroll_jobs',
    current_schema());
  ALTER FUNCTION due_report_schedules(date) OWNER TO payroll_jobs;
  EXECUTE format('REVOKE CREATE ON SCHEMA %I FROM payroll_jobs',
    current_schema());
END $$;
REVOKE ALL ON FUNCTION due_report_schedules(date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION due_report_schedules(date) TO payroll_app;
