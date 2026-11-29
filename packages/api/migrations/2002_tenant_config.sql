-- Tenant configuration, step 2 of 10. Every applied pack is a version
-- (append only: rows are never changed or deleted, a rollback is a new
-- version that re-applies an older one). `tenant_config_current` points
-- at the live version.

CREATE TABLE tenant_config_versions (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  parent_id uuid,
  -- 'sha256-' and 64 hex digits; 'backfill' marks version 1 of a
  -- company that existed before configuration packs (migration 2010).
  digest text NOT NULL
    CHECK (digest = 'backfill' OR digest ~ '^sha256-[0-9a-f]{64}$'),
  -- The client layer as applied (configuration only, never records).
  pack jsonb NOT NULL,
  applied_by uuid,
  reviewed_by uuid,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  UNIQUE (company_id, version),
  FOREIGN KEY (company_id, parent_id)
    REFERENCES tenant_config_versions (company_id, id),
  -- Production needs a second person; a reviewer is never the applier.
  CHECK (reviewed_by IS NULL OR reviewed_by IS DISTINCT FROM applied_by)
);

CREATE TABLE tenant_config_current (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  version_id uuid NOT NULL,
  updated_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, version_id)
    REFERENCES tenant_config_versions (company_id, id)
);

ALTER TABLE tenant_config_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_current ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_current FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_config_versions_tenant ON tenant_config_versions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY tenant_config_current_tenant ON tenant_config_current
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

-- Versions: read and add only. The current pointer moves.
GRANT SELECT, INSERT ON tenant_config_versions TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON tenant_config_current TO payroll_app;
