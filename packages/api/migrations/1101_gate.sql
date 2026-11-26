-- Plan 11 Task 2: the pre-pay gate. Contract salary figures entered
-- by HR (amounts and note sealed under the company key) and the
-- acknowledgements of review findings, bound to the run's input hash
-- through the finding fingerprint. Insert and select only.

CREATE TABLE contract_salaries (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  employee_id uuid NOT NULL,
  basic_enc text NOT NULL,
  total_enc text NOT NULL,
  effective_from date NOT NULL,
  source text NOT NULL
    CHECK (source IN ('mohre-contract', 'offer-letter', 'other')),
  note_enc text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id)
);
CREATE INDEX contract_salaries_employee
  ON contract_salaries (company_id, employee_id, effective_from);

CREATE TABLE gate_acknowledgements (
  company_id uuid NOT NULL REFERENCES companies (id),
  run_id uuid NOT NULL,
  fingerprint text NOT NULL CHECK (fingerprint ~ '^[0-9a-f]{64}$'),
  acknowledged_by uuid NOT NULL,
  acknowledged_at timestamptz NOT NULL,
  note_enc text NOT NULL,
  PRIMARY KEY (run_id, fingerprint),
  FOREIGN KEY (company_id, run_id) REFERENCES pay_runs (company_id, id)
);

ALTER TABLE contract_salaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_salaries FORCE ROW LEVEL SECURITY;
ALTER TABLE gate_acknowledgements ENABLE ROW LEVEL SECURITY;
ALTER TABLE gate_acknowledgements FORCE ROW LEVEL SECURITY;

CREATE POLICY contract_salaries_tenant ON contract_salaries
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY gate_acknowledgements_tenant ON gate_acknowledgements
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON contract_salaries, gate_acknowledgements
  TO payroll_app;
