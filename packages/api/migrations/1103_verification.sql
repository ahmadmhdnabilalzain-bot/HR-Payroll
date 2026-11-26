-- Plan 11 Task 6: verifiable payslips. One active Ed25519 key per
-- company; the 32-byte seed is sealed under the company data key and
-- never leaves the server; the raw public key is stored in clear.
-- A seal binds a payslip body hash to a key; a correction (Task 7)
-- marks it superseded. No delete grant.

CREATE TABLE verification_keys (
  company_id uuid NOT NULL REFERENCES companies (id),
  kid text NOT NULL CHECK (kid ~ '^[0-9a-f]{16}$'),
  status text NOT NULL CHECK (status IN ('active', 'retired', 'revoked')),
  public_key text NOT NULL,
  seed_enc text NOT NULL,
  created_at timestamptz NOT NULL,
  retired_at timestamptz,
  revoked_at timestamptz,
  PRIMARY KEY (company_id, kid)
);
CREATE UNIQUE INDEX verification_keys_one_active
  ON verification_keys (company_id) WHERE status = 'active';

CREATE TABLE payslip_seals (
  company_id uuid NOT NULL REFERENCES companies (id),
  payslip_id uuid NOT NULL,
  kid text NOT NULL,
  issued_at timestamptz NOT NULL,
  body_hash text NOT NULL CHECK (body_hash ~ '^[0-9a-f]{64}$'),
  token text NOT NULL,
  status text NOT NULL CHECK (status IN ('current', 'superseded')),
  PRIMARY KEY (payslip_id, kid),
  FOREIGN KEY (company_id, kid)
    REFERENCES verification_keys (company_id, kid)
);

ALTER TABLE verification_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_keys FORCE ROW LEVEL SECURITY;
ALTER TABLE payslip_seals ENABLE ROW LEVEL SECURITY;
ALTER TABLE payslip_seals FORCE ROW LEVEL SECURITY;

CREATE POLICY verification_keys_tenant ON verification_keys
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY payslip_seals_tenant ON payslip_seals
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON verification_keys, payslip_seals
  TO payroll_app;
