-- Claims repaid through the pay file (LEDGER 24bn residual). When the
-- file is marked paid, the claims of its run that reached the ledger are
-- repaid (2130 to 1090, event `expense-paid`); when the statement line
-- that carries the file is matched, 1090 clears to the cash side
-- (event `statement-match`) and the claim is closed. One row per claim:
-- `repaid_*` is the first step, `matched_*` the second, and a claim with
-- `matched_at` set is closed. The ledger journals are the books; this
-- row only says which claim each step covered.
CREATE TABLE expense_claim_repayments (
  company_id uuid NOT NULL REFERENCES companies (id),
  claim_id uuid NOT NULL,
  entity_id uuid NOT NULL,
  pay_run_id uuid,
  file_id text NOT NULL CHECK (file_id ~ '^[A-Za-z0-9._:-]{1,80}$'),
  gross bigint NOT NULL CHECK (gross > 0),
  repaid_on date NOT NULL,
  repaid_by uuid NOT NULL,
  repaid_at timestamptz NOT NULL,
  matched_line text CHECK (matched_line ~ '^[A-Za-z0-9._:-]{1,80}$'),
  matched_on date,
  matched_by uuid,
  matched_at timestamptz,
  PRIMARY KEY (company_id, claim_id),
  FOREIGN KEY (company_id, claim_id)
    REFERENCES expense_claims (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  CHECK ((matched_at IS NULL) = (matched_line IS NULL)
    AND (matched_at IS NULL) = (matched_on IS NULL)
    AND (matched_at IS NULL) = (matched_by IS NULL))
);
CREATE INDEX expense_claim_repayments_file
  ON expense_claim_repayments (company_id, file_id);

ALTER TABLE expense_claim_repayments ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_claim_repayments FORCE ROW LEVEL SECURITY;
CREATE POLICY expense_claim_repayments_tenant ON expense_claim_repayments
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON expense_claim_repayments TO payroll_app;
GRANT UPDATE (matched_line, matched_on, matched_by, matched_at)
  ON expense_claim_repayments TO payroll_app;
