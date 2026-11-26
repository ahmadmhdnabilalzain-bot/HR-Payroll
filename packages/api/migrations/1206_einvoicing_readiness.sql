-- Plan 12: the e-invoicing readiness tracker (provider appointment,
-- steps), one row per company with an optimistic version. Deadlines
-- and fines are never stored; they come from the engine pack.

CREATE TABLE einvoicing_readiness (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  body jsonb NOT NULL,
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL
);

ALTER TABLE einvoicing_readiness ENABLE ROW LEVEL SECURITY;
ALTER TABLE einvoicing_readiness FORCE ROW LEVEL SECURITY;
CREATE POLICY einvoicing_readiness_tenant ON einvoicing_readiness
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON einvoicing_readiness TO payroll_app;
