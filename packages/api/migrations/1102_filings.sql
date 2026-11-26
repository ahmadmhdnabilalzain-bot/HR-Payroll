-- Plan 11 Task 5: payment records a person entered (the product pays
-- nobody). "Late" means no record by the due date. A correction
-- overwrites the row and is audited; the GPSSA amount due is sealed.

CREATE TABLE filings (
  company_id uuid NOT NULL REFERENCES companies (id),
  kind text NOT NULL CHECK (kind IN ('wps-salary', 'gpssa')),
  year integer NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  month integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  done_on date NOT NULL,
  amount_due_enc text,
  recorded_by uuid NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, kind, year, month),
  CHECK (kind = 'gpssa' OR amount_due_enc IS NULL)
);

ALTER TABLE filings ENABLE ROW LEVEL SECURITY;
ALTER TABLE filings FORCE ROW LEVEL SECURITY;
CREATE POLICY filings_tenant ON filings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON filings TO payroll_app;
