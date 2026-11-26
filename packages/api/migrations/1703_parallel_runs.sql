-- Plan 17 Task 4: parallel runs. The comparison (amounts, names,
-- traces) is stored encrypted (AAD
-- "<companyId>:parallel_runs:result:<id>"); only the counts are clear.

CREATE TABLE parallel_runs (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  import_id uuid NOT NULL,
  year integer NOT NULL,
  month integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  measured jsonb NOT NULL,
  result_enc text NOT NULL,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, import_id)
    REFERENCES import_batches (company_id, id)
);

ALTER TABLE parallel_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE parallel_runs FORCE ROW LEVEL SECURITY;
CREATE POLICY parallel_runs_tenant ON parallel_runs
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT, UPDATE ON parallel_runs TO payroll_app;
