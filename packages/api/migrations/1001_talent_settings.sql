-- Plan 10 Task 1: talent settings (one row per company, optimistic
-- version; values are product defaults or company rules, not law)
-- and company rating scales. No deletes: a scale is retired.

CREATE TABLE talent_settings (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  body jsonb NOT NULL,
  updated_by uuid NOT NULL REFERENCES users (id),
  updated_at timestamptz NOT NULL
);

CREATE TABLE rating_scales (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  name text NOT NULL,
  levels jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('active', 'retired')),
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id)
);

ALTER TABLE talent_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent_settings FORCE ROW LEVEL SECURITY;
ALTER TABLE rating_scales ENABLE ROW LEVEL SECURITY;
ALTER TABLE rating_scales FORCE ROW LEVEL SECURITY;

CREATE POLICY talent_settings_tenant ON talent_settings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY rating_scales_tenant ON rating_scales
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON talent_settings TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON rating_scales TO payroll_app;
