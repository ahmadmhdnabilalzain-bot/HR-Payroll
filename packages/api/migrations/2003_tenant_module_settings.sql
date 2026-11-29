-- Tenant configuration, step 3 of 10. One row per module (or per
-- integration, as `integration:<id>`) holding its settings. A module
-- writes its own row through its own settings service, so that
-- module's validation and audit still run (spec 3.4).

CREATE TABLE tenant_module_settings (
  company_id uuid NOT NULL REFERENCES companies (id),
  module_id text NOT NULL CHECK (module_id ~ '^[a-z][a-z0-9:-]{0,63}$'),
  schema_version integer NOT NULL CHECK (schema_version >= 1),
  settings jsonb NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, module_id)
);

ALTER TABLE tenant_module_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_module_settings FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_module_settings_tenant ON tenant_module_settings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON tenant_module_settings TO payroll_app;
