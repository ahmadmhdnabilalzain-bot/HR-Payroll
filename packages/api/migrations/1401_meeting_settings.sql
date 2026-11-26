-- Plan 14: per-company meeting settings. Everything off and no
-- retention until the owner chooses (Rulings 1, 21).

CREATE TABLE meeting_settings (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 0),
  body jsonb NOT NULL,
  updated_by uuid NOT NULL REFERENCES users (id),
  updated_at timestamptz NOT NULL
);

ALTER TABLE meeting_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_settings FORCE ROW LEVEL SECURITY;

CREATE POLICY meeting_settings_tenant ON meeting_settings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON meeting_settings TO payroll_app;
