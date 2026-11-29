-- Finance slice A0 (spec 3.7, Appendix D2): the ledger's own tax codes.
-- A code names a treatment, never a rate (the rate is read from the
-- engine rule pack). `undetermined` is a code a person must resolve
-- before a line posts as decided. Plan 12's `tax_categories` is the VAT
-- register's list and stays a separate table; 1811 (books mode, later)
-- adds a nullable link between them.

CREATE TABLE tax_codes (
  company_id uuid NOT NULL REFERENCES companies (id),
  code text NOT NULL CHECK (code ~ '^[A-Z][A-Z0-9-]{0,7}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  name_ar text NOT NULL CHECK (char_length(name_ar) BETWEEN 1 AND 80),
  name_ar_reviewed boolean NOT NULL DEFAULT false,
  direction text NOT NULL CHECK (direction IN ('input', 'output', 'both')),
  treatment text NOT NULL CHECK (treatment IN ('standard', 'zero',
    'exempt', 'out-of-scope', 'reverse-charge', 'import',
    'undetermined')),
  -- VAT 201 box keys, for reference only (a label, not a figure).
  boxes text[] NOT NULL DEFAULT '{}'
    CHECK (cardinality(boxes) <= 8
      AND array_to_string(boxes, ',') ~ '^([a-z0-9][a-z0-9-]{0,23}(,|$))*$'),
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, code)
);

-- A code's direction and treatment never change once it exists: a
-- posted line must keep its meaning. A person who decides an
-- `undetermined` line records the choice on the line (slice A1a), not
-- here.
CREATE FUNCTION tax_codes_locked() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF NEW.company_id <> OLD.company_id OR NEW.code <> OLD.code
    OR NEW.direction <> OLD.direction OR NEW.treatment <> OLD.treatment
    OR NEW.created_at <> OLD.created_at
    OR NEW.created_by <> OLD.created_by THEN
    RAISE EXCEPTION 'a tax code keeps its direction and treatment';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER tax_codes_locked
  BEFORE UPDATE ON tax_codes
  FOR EACH ROW EXECUTE FUNCTION tax_codes_locked();

ALTER TABLE tax_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_codes FORCE ROW LEVEL SECURITY;
CREATE POLICY tax_codes_tenant ON tax_codes
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON tax_codes TO payroll_app;
GRANT UPDATE (name, name_ar, name_ar_reviewed, boxes, active, updated_at)
  ON tax_codes TO payroll_app;

-- An account's default tax code must exist in its company.
ALTER TABLE ledger_accounts
  ADD CONSTRAINT ledger_accounts_default_tax_code_fk
  FOREIGN KEY (company_id, default_tax_code)
  REFERENCES tax_codes (company_id, code);
