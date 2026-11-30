-- Payables gaps (LEDGER 24aa cuts): the supplier threshold settings, the
-- per-field review marks on a bill, and the XML type on uploaded files.
-- Nothing here moves money and nothing here is a statutory figure: the
-- threshold amounts are what the company enters; none ships with the
-- product (a source for each number is not read in this repository).

-- The supplier test settings, one row per entity. Every figure is null
-- until a person enters it; the test then says "not computed".
CREATE TABLE supplier_threshold_settings (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  window_months integer CHECK (window_months IS NULL
    OR window_months BETWEEN 1 AND 60),
  bank_letter_fils bigint CHECK (bank_letter_fils IS NULL
    OR bank_letter_fils > 0),
  high_total_fils bigint CHECK (high_total_fils IS NULL
    OR high_total_fils > 0),
  small_invoice_fils bigint CHECK (small_invoice_fils IS NULL
    OR small_invoice_fils > 0),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, entity_id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id)
);
CREATE TRIGGER supplier_threshold_no_delete
  BEFORE DELETE ON supplier_threshold_settings
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- A person's mark on one field of a bill: who and when. Append-only;
-- the latest mark of a field is the one in force.
CREATE TABLE bill_field_reviews (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  bill_id uuid NOT NULL,
  field_key text NOT NULL CHECK (field_key IN ('supplier', 'trn',
    'address', 'number', 'issueDate', 'dueDate', 'currency', 'subtotal',
    'vat', 'total', 'iban', 'po', 'lines')),
  outcome text NOT NULL CHECK (outcome IN ('confirmed', 'needs-fix')),
  note text CHECK (note IS NULL OR char_length(note) BETWEEN 1 AND 300),
  reviewed_by uuid NOT NULL,
  reviewed_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, bill_id) REFERENCES bills (company_id, id)
);
CREATE INDEX bill_field_reviews_by_bill
  ON bill_field_reviews (company_id, bill_id, field_key, reviewed_at);
CREATE TRIGGER bill_field_reviews_append_only
  BEFORE UPDATE OR DELETE ON bill_field_reviews
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['supplier_threshold_settings',
    'bill_field_reviews'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (company_id = '
      'app_company_id()) WITH CHECK (company_id = app_company_id())',
      t || '_tenant', t);
    EXECUTE format('GRANT SELECT, INSERT ON %I TO payroll_app', t);
  END LOOP;
END
$$;
GRANT UPDATE (window_months, bank_letter_fils, high_total_fils,
  small_invoice_fils, version, updated_by, updated_at)
  ON supplier_threshold_settings TO payroll_app;

-- Uploaded files may be XML (a received e-invoice kept as it came). The
-- API accepts it only for a payables upload, decided from the bytes.
ALTER TABLE files DROP CONSTRAINT files_mime_check;
ALTER TABLE files ADD CONSTRAINT files_mime_check CHECK (mime IN
  ('application/pdf', 'image/png', 'image/jpeg', 'application/xml'));
