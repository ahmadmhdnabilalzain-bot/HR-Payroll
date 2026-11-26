-- Plan 17 Task 1: import batches. The uploaded file is stored
-- encrypted in the blob store (AAD
-- "<companyId>:import_batches:file:<batchId>"); the parsed grid is never
-- stored (Ruling 5), only the header row and the counts.

CREATE TABLE import_batches (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  kind text NOT NULL CHECK (kind IN ('employees', 'salaries',
    'leave-balances', 'attendance', 'payroll-results')),
  format text NOT NULL CHECK (format IN ('csv', 'xlsx')),
  file_name text NOT NULL,
  sheet_name text,
  sha256 text NOT NULL,
  blob_key text NOT NULL,
  row_count integer NOT NULL,
  columns jsonb NOT NULL,
  suggested jsonb NOT NULL,
  mapping jsonb,
  status text NOT NULL CHECK (status IN ('uploaded', 'mapped',
    'validated', 'committed', 'rolled-back', 'discarded')),
  counts jsonb,
  plan_hash text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  validated_at timestamptz,
  committed_by uuid,
  committed_at timestamptz,
  rolled_back_by uuid,
  rolled_back_at timestamptz,
  rollback_reason text,
  UNIQUE (company_id, id)
);

CREATE INDEX import_batches_company ON import_batches (company_id,
  created_at);

ALTER TABLE import_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_batches FORCE ROW LEVEL SECURITY;
CREATE POLICY import_batches_tenant ON import_batches
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT, UPDATE ON import_batches TO payroll_app;
