-- Plan 11 Task 9: inspection packs (one signed ZIP each, stored as a
-- generated file and as an evidence item). Insert and select only.

CREATE TABLE inspection_packs (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  from_date date NOT NULL,
  to_date date NOT NULL,
  parts text[] NOT NULL,
  employee_count integer NOT NULL CHECK (employee_count >= 0),
  file_id uuid NOT NULL,
  size integer NOT NULL CHECK (size >= 1),
  sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  kid text NOT NULL,
  evidence_id uuid NOT NULL,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  CHECK (to_date >= from_date),
  FOREIGN KEY (company_id, file_id) REFERENCES files (company_id, id)
);

ALTER TABLE inspection_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE inspection_packs FORCE ROW LEVEL SECURITY;
CREATE POLICY inspection_packs_tenant ON inspection_packs
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON inspection_packs TO payroll_app;
