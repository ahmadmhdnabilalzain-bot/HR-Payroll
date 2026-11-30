-- Pay correction after sign-off (spec sections 7 and 7a, LEDGER 24ac
-- pattern). A correction is its own record linked to an approved run.
-- The run, its snapshot and its signatures are never touched. The
-- changed lines are a second table, the signatures a third (insert-only
-- like pay_run_signoffs). Amounts, notes and the reason are sealed.

CREATE TABLE pay_corrections (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  pay_run_id uuid NOT NULL,
  status text NOT NULL
    CHECK (status IN ('draft', 'signed-off', 'declined', 'void')),
  reason_enc text NOT NULL,
  -- The run's chain at the time (the two-step default when the run has
  -- none): [{ "who": "hr" | "finance" | "owner", "mfaStepUp": boolean }].
  chain jsonb NOT NULL CHECK (jsonb_typeof(chain) = 'array'
    AND jsonb_array_length(chain) BETWEEN 2 AND 5),
  line_count integer NOT NULL CHECK (line_count >= 1),
  -- A line changes the salary file: the run's next file replaces it.
  changes_salary_file boolean NOT NULL,
  prepared_by uuid NOT NULL,
  prepared_at timestamptz NOT NULL,
  -- Who and when it was signed off, declined or voided.
  decided_by uuid,
  decided_at timestamptz,
  -- What signing off did, sealed (set once, with the sign-off).
  effects_enc text,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, pay_run_id)
    REFERENCES pay_runs (company_id, id),
  CONSTRAINT pay_corrections_decided CHECK (
    (status = 'draft') = (decided_at IS NULL) AND
    (status = 'draft') = (decided_by IS NULL)),
  CONSTRAINT pay_corrections_effects CHECK (
    (status = 'signed-off') = (effects_enc IS NOT NULL))
);
CREATE INDEX pay_corrections_run ON pay_corrections (company_id, pay_run_id);

CREATE TABLE pay_correction_lines (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  correction_id uuid NOT NULL,
  position integer NOT NULL CHECK (position >= 1),
  employee_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('overtime', 'deduction', 'other')),
  direction text NOT NULL
    CHECK (direction IN ('owed-to-person', 'owed-back')),
  on_file boolean NOT NULL,
  -- { "amountFils": "12000", "note": string | null }, sealed.
  body_enc text NOT NULL,
  UNIQUE (company_id, correction_id, position),
  FOREIGN KEY (company_id, correction_id)
    REFERENCES pay_corrections (company_id, id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id)
);

CREATE TABLE pay_correction_signoffs (
  company_id uuid NOT NULL REFERENCES companies (id),
  correction_id uuid NOT NULL,
  step integer NOT NULL CHECK (step BETWEEN 1 AND 5),
  signed_by uuid NOT NULL,
  signed_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, correction_id, step),
  -- A person signs one step of a correction, whatever the handler does.
  UNIQUE (company_id, correction_id, signed_by),
  FOREIGN KEY (company_id, correction_id)
    REFERENCES pay_corrections (company_id, id)
);

-- Lines and signatures go only into a draft correction; a signature
-- goes in order and within the chain.
CREATE FUNCTION pay_correction_children_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
DECLARE
  cid uuid;
  st text;
  steps integer;
  signed integer;
BEGIN
  cid := NEW.correction_id;
  EXECUTE format(
    'SELECT status, jsonb_array_length(chain) FROM %I.pay_corrections
     WHERE company_id = $1 AND id = $2', TG_TABLE_SCHEMA)
    INTO st, steps USING NEW.company_id, cid;
  IF st IS DISTINCT FROM 'draft' THEN
    RAISE EXCEPTION 'lines and signatures go only into a draft correction';
  END IF;
  IF TG_TABLE_NAME = 'pay_correction_signoffs' THEN
    EXECUTE format(
      'SELECT count(*) FROM %I.pay_correction_signoffs
       WHERE company_id = $1 AND correction_id = $2', TG_TABLE_SCHEMA)
      INTO signed USING NEW.company_id, cid;
    IF NEW.step <> signed + 1 OR NEW.step > steps THEN
      RAISE EXCEPTION 'step % is out of order (% signed, % steps)',
        NEW.step, signed, steps;
    END IF;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER pay_correction_lines_guard
  BEFORE INSERT ON pay_correction_lines
  FOR EACH ROW EXECUTE FUNCTION pay_correction_children_guard();
CREATE TRIGGER pay_correction_signoffs_guard
  BEFORE INSERT ON pay_correction_signoffs
  FOR EACH ROW EXECUTE FUNCTION pay_correction_children_guard();

-- The record's own content never changes; a draft is decided once. A
-- signed-off correction has every step signed and is decided by the
-- person who signed the last step.
CREATE FUNCTION pay_corrections_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
DECLARE
  signed integer;
  last_signer uuid;
BEGIN
  IF OLD.status <> 'draft' THEN
    RAISE EXCEPTION 'pay correction % is %, not a draft', OLD.id,
      OLD.status;
  END IF;
  IF NEW.pay_run_id <> OLD.pay_run_id OR NEW.chain <> OLD.chain
     OR NEW.reason_enc <> OLD.reason_enc
     OR NEW.line_count <> OLD.line_count
     OR NEW.changes_salary_file <> OLD.changes_salary_file
     OR NEW.prepared_by <> OLD.prepared_by
     OR NEW.prepared_at <> OLD.prepared_at THEN
    RAISE EXCEPTION 'a pay correction keeps its run, chain and lines';
  END IF;
  IF NEW.status = 'signed-off' THEN
    EXECUTE format(
      'SELECT count(*), (max(signed_by::text) FILTER (WHERE step
         = jsonb_array_length($3)))::uuid FROM %I.pay_correction_signoffs
       WHERE company_id = $1 AND correction_id = $2', TG_TABLE_SCHEMA)
      INTO signed, last_signer USING NEW.company_id, NEW.id, NEW.chain;
    IF signed <> jsonb_array_length(NEW.chain)
       OR last_signer IS DISTINCT FROM NEW.decided_by THEN
      RAISE EXCEPTION 'pay correction % is not signed through its chain',
        NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER pay_corrections_guard
  BEFORE UPDATE ON pay_corrections
  FOR EACH ROW EXECUTE FUNCTION pay_corrections_guard();

-- The salary file: a signed-off correction that changes what it pays is
-- applied by the next file, which replaces the current one (24ac chain).
ALTER TABLE sif_files
  ADD COLUMN pay_corrections_applied integer NOT NULL DEFAULT 0
    CHECK (pay_corrections_applied >= 0);
ALTER TABLE sif_files DROP CONSTRAINT sif_files_supersede_reason_check;
ALTER TABLE sif_files ADD CONSTRAINT sif_files_supersede_reason_check
  CHECK (supersede_reason IN ('route-changed', 'account-corrected',
    'pay-corrected'));

ALTER TABLE pay_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_corrections FORCE ROW LEVEL SECURITY;
ALTER TABLE pay_correction_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_correction_lines FORCE ROW LEVEL SECURITY;
ALTER TABLE pay_correction_signoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_correction_signoffs FORCE ROW LEVEL SECURITY;
CREATE POLICY pay_corrections_tenant ON pay_corrections
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY pay_correction_lines_tenant ON pay_correction_lines
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY pay_correction_signoffs_tenant ON pay_correction_signoffs
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT, UPDATE ON pay_corrections TO payroll_app;
GRANT SELECT, INSERT ON pay_correction_lines, pay_correction_signoffs
  TO payroll_app;
