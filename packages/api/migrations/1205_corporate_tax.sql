-- Plan 12: corporate tax worksheets. The company's accounting figures
-- are sealed with the company key (inputs_enc, Ruling 14); results are
-- worked out on read and never stored.

CREATE TABLE ct_worksheets (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  period_start date NOT NULL,
  period_end date NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'final')),
  version integer NOT NULL CHECK (version >= 0),
  inputs_enc text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (company_id, period_start),
  UNIQUE (company_id, id),
  CHECK (period_start <= period_end),
  CHECK (status <> 'final' OR inputs_enc IS NOT NULL)
);

ALTER TABLE ct_worksheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ct_worksheets FORCE ROW LEVEL SECURITY;
CREATE POLICY ct_worksheets_tenant ON ct_worksheets
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON ct_worksheets TO payroll_app;
