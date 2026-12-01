-- Live reader sync: the reader registry (code, site, kind, active, the
-- connector and its cursor) and the sync log, one row per run. A run
-- books matched punches in the attendance register with source
-- 'reader'; the rest wait in device_punches (2091) for a match.
-- 2095 left 'device' in the database and not in the contract: the
-- contract now lists 'device' and 'reader' both.

CREATE TABLE device_registry (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  code text NOT NULL CHECK (code ~ '^[A-Z0-9][A-Z0-9-]{1,31}$'),
  site text NOT NULL CHECK (length(site) BETWEEN 1 AND 100),
  kind text NOT NULL
    CHECK (kind IN ('face', 'fingerprint', 'card', 'kiosk')),
  active boolean NOT NULL DEFAULT true,
  connector text NOT NULL DEFAULT 'demo-reader'
    CHECK (connector IN ('demo-reader')),
  sync_cursor timestamptz,
  last_sync_at timestamptz,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, code)
);

CREATE TABLE device_sync_runs (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  device_code text NOT NULL,
  connector text NOT NULL CHECK (connector IN ('demo-reader')),
  status text NOT NULL CHECK (status IN ('ok', 'failed')),
  failure text CHECK (failure IN ('offline', 'timeout', 'refused')),
  attempt integer NOT NULL CHECK (attempt >= 1),
  retry_of uuid REFERENCES device_sync_runs (id),
  retried boolean NOT NULL DEFAULT false,
  cursor_before timestamptz,
  cursor_after timestamptz,
  until_at timestamptz NOT NULL,
  pulled integer NOT NULL CHECK (pulled >= 0),
  matched integer NOT NULL CHECK (matched >= 0),
  unmatched integer NOT NULL CHECK (unmatched >= 0),
  duplicates integer NOT NULL CHECK (duplicates >= 0),
  errors jsonb NOT NULL DEFAULT '[]'::jsonb,
  started_at timestamptz NOT NULL,
  created_by uuid NOT NULL,
  FOREIGN KEY (company_id, device_code)
    REFERENCES device_registry (company_id, code),
  CHECK ((status = 'failed') = (failure IS NOT NULL))
);

CREATE INDEX device_sync_runs_recent
  ON device_sync_runs (company_id, started_at DESC);

ALTER TABLE device_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_registry FORCE ROW LEVEL SECURITY;
CREATE POLICY device_registry_tenant ON device_registry
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT, UPDATE ON device_registry TO payroll_app;

ALTER TABLE device_sync_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_sync_runs FORCE ROW LEVEL SECURITY;
CREATE POLICY device_sync_runs_tenant ON device_sync_runs
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT, UPDATE ON device_sync_runs TO payroll_app;

ALTER TABLE attendance DROP CONSTRAINT attendance_source_check;
ALTER TABLE attendance ADD CONSTRAINT attendance_source_check
  CHECK (source IN ('self', 'hr', 'correction', 'device', 'reader'));

ALTER TABLE attendance DROP CONSTRAINT attendance_device_link;
ALTER TABLE attendance ADD CONSTRAINT attendance_device_link
  CHECK (device_punch_id IS NULL OR source IN ('device', 'reader'));
