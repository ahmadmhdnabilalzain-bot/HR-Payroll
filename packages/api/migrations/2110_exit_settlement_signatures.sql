-- The leaver's settlement document: signed (on paper, recorded by HR,
-- or typed by the leaver) or refused. It is the server's gate for the
-- residence visa cancellation step and for closing the exit (LEDGER
-- 24cd item 7). One live record per exit; undoing keeps the row with
-- `withdrawn_at`. The signature is made on one settlement version.

CREATE TABLE exit_settlement_signatures (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  exit_id uuid NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('signed', 'refused')),
  method text NOT NULL CHECK (method IN ('paper', 'typed')),
  settlement_version integer NOT NULL CHECK (settlement_version >= 1),
  recorded_by uuid NOT NULL REFERENCES users (id),
  recorded_at timestamptz NOT NULL,
  withdrawn_at timestamptz,
  withdrawn_by uuid REFERENCES users (id),
  FOREIGN KEY (company_id, exit_id) REFERENCES exits (company_id, id),
  CHECK ((withdrawn_at IS NULL) = (withdrawn_by IS NULL))
);
CREATE UNIQUE INDEX exit_settlement_signatures_live
  ON exit_settlement_signatures (company_id, exit_id)
  WHERE withdrawn_at IS NULL;

ALTER TABLE exit_settlement_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE exit_settlement_signatures FORCE ROW LEVEL SECURITY;
CREATE POLICY exit_settlement_signatures_tenant
  ON exit_settlement_signatures
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT, UPDATE ON exit_settlement_signatures
  TO payroll_app;
