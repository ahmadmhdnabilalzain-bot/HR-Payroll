-- Plan 12: Decision 17 assessments, one per purchase document. The
-- company's attestations and the engine result are stored as shown;
-- they never change the document's claimed VAT.

CREATE TABLE employee_expense_vat (
  company_id uuid NOT NULL REFERENCES companies (id),
  document_id uuid PRIMARY KEY,
  case_code text NOT NULL CHECK (case_code IN ('transport', 'food-remote',
    'accommodation', 'new-employee-accommodation', 'phone-internet',
    'parking')),
  attestations jsonb NOT NULL,
  stay_days integer CHECK (stay_days BETWEEN 1 AND 3650),
  policy_reference text,
  expense_date date NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('conditions-met',
    'condition-not-met', 'not-assessed')),
  result jsonb NOT NULL,
  assessed_by uuid NOT NULL,
  assessed_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, document_id)
    REFERENCES vat_documents (company_id, id)
);

ALTER TABLE employee_expense_vat ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_expense_vat FORCE ROW LEVEL SECURITY;
CREATE POLICY employee_expense_vat_tenant ON employee_expense_vat
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON employee_expense_vat TO payroll_app;
