-- Deduction amounts sealed at rest, and the leaver settlement setting
-- (LEDGER 24av, 24ap).
--
-- 1. pay_deductions keeps its amount and instalment sealed under the
--    company key (like salary_enc), in amount_enc / instalment_enc. The
--    clear columns become nullable: a new row writes only the sealed
--    columns, an older row is sealed by the application (the API seals
--    each legacy row it meets, then nulls the clear columns). Reads
--    open the sealed value and fall back to the clear one for a row not
--    yet sealed. The key is never in the database.
-- 2. pay_leaver_settings: whether a leaver's settlement net joins the
--    salary file as its own line. Versioned and insert-only. No row
--    means off, which changes nothing in any run.

ALTER TABLE pay_deductions
  ADD COLUMN amount_enc text,
  ADD COLUMN instalment_enc text,
  ALTER COLUMN amount_fils DROP NOT NULL;

ALTER TABLE pay_deductions DROP CONSTRAINT pay_deductions_instalment;
ALTER TABLE pay_deductions
  ADD CONSTRAINT pay_deductions_instalment CHECK (
    (kind = 'loan') = (instalment_fils IS NOT NULL OR
      instalment_enc IS NOT NULL)),
  ADD CONSTRAINT pay_deductions_amount_present CHECK (
    amount_fils IS NOT NULL OR amount_enc IS NOT NULL);

-- The one allowed change to an amount is sealing it: the clear value
-- goes to null in the same update that sets the sealed one. A sealed
-- value never changes.
CREATE OR REPLACE FUNCTION pay_deductions_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF NEW.kind <> OLD.kind OR NEW.ref <> OLD.ref
     OR NEW.employee_id <> OLD.employee_id
     OR NEW.consent_on_file <> OLD.consent_on_file THEN
    RAISE EXCEPTION 'a deduction keeps its person, kind and ref';
  END IF;
  IF (OLD.amount_enc IS NOT NULL
        AND NEW.amount_enc IS DISTINCT FROM OLD.amount_enc)
     OR (OLD.instalment_enc IS NOT NULL
        AND NEW.instalment_enc IS DISTINCT FROM OLD.instalment_enc)
     OR (OLD.amount_fils IS NULL AND NEW.amount_fils IS NOT NULL)
     OR (OLD.instalment_fils IS NULL AND NEW.instalment_fils IS NOT NULL)
     OR (NEW.amount_fils IS NOT NULL
        AND NEW.amount_fils IS DISTINCT FROM OLD.amount_fils)
     OR (NEW.instalment_fils IS NOT NULL
        AND NEW.instalment_fils IS DISTINCT FROM OLD.instalment_fils)
     OR (NEW.amount_fils IS NULL AND NEW.amount_enc IS NULL)
     OR (OLD.amount_enc IS NULL AND NEW.amount_enc IS NOT NULL
        AND NEW.amount_fils IS NOT NULL) THEN
    RAISE EXCEPTION 'a deduction keeps its amounts';
  END IF;
  IF OLD.amount_enc IS NULL AND NEW.amount_enc IS NOT NULL THEN
    -- Sealing: nothing else about the row moves.
    IF NEW.status <> OLD.status THEN
      RAISE EXCEPTION 'sealing a deduction changes nothing else';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.status <> 'open' THEN
    RAISE EXCEPTION 'deduction % is %, not open', OLD.id, OLD.status;
  END IF;
  RETURN NEW;
END
$$;

CREATE TABLE pay_leaver_settings (
  company_id uuid NOT NULL REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  settlement_in_file boolean NOT NULL,
  set_by uuid NOT NULL,
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, version)
);
ALTER TABLE pay_leaver_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_leaver_settings FORCE ROW LEVEL SECURITY;
CREATE POLICY pay_leaver_settings_tenant ON pay_leaver_settings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT ON pay_leaver_settings TO payroll_app;
