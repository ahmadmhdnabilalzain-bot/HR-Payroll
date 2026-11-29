-- The pay run's sign-off chain (LEDGER 24bg, spec section 10).
--
-- A company may set an ordered chain of steps (HR prepares, Finance
-- checks, the owner signs last by default). Versioned and insert-only
-- like the payroll policy. A run copies the chain it started under, so
-- a later change never moves a run in flight. A company with no chain
-- keeps the two-step behaviour (the run's chain stays null).

CREATE TABLE pay_run_chain_versions (
  company_id uuid NOT NULL REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  -- [{ "who": "hr" | "finance" | "owner", "mfaStepUp": boolean }, ...]
  steps jsonb NOT NULL CHECK (jsonb_typeof(steps) = 'array'
    AND jsonb_array_length(steps) BETWEEN 2 AND 5),
  set_by uuid NOT NULL,
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, version)
);

-- The chain a run started under (null: a run without a chain). Set once
-- while the run is a draft; frozen with the run.
ALTER TABLE pay_runs
  ADD COLUMN chain jsonb CHECK (chain IS NULL OR (
    jsonb_typeof(chain) = 'array' AND jsonb_array_length(chain) BETWEEN 2
    AND 5)),
  ADD COLUMN chain_version integer CHECK (chain_version >= 1),
  ADD CONSTRAINT pay_runs_chain_shape
    CHECK ((chain IS NULL) = (chain_version IS NULL));

-- One row per signed step. Step 1 is the preparer (written when the
-- run is made). Insert-only: a signature is never changed or removed.
CREATE TABLE pay_run_signoffs (
  company_id uuid NOT NULL REFERENCES companies (id),
  pay_run_id uuid NOT NULL,
  step integer NOT NULL CHECK (step BETWEEN 1 AND 5),
  signed_by uuid NOT NULL,
  signed_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, pay_run_id, step),
  -- A person signs one step of a run, whatever the handler does.
  UNIQUE (company_id, pay_run_id, signed_by),
  FOREIGN KEY (company_id, pay_run_id) REFERENCES pay_runs (company_id, id)
);

-- A signature goes only into a draft run that has a chain, in order
-- (the next step, within the chain), and a person who signed an
-- earlier step cannot sign another (the unique key above; this adds the
-- order and the draft rule that a key cannot express).
CREATE FUNCTION pay_run_signoffs_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
DECLARE
  run_status text;
  steps integer;
  signed integer;
BEGIN
  -- The schema is per deployment (and per test case), so qualify it.
  EXECUTE format(
    'SELECT status, jsonb_array_length(chain) FROM %I.pay_runs
     WHERE company_id = $1 AND id = $2', TG_TABLE_SCHEMA)
    INTO run_status, steps USING NEW.company_id, NEW.pay_run_id;
  IF run_status IS DISTINCT FROM 'draft' OR steps IS NULL THEN
    RAISE EXCEPTION 'signatures go only into a draft run with a chain';
  END IF;
  EXECUTE format(
    'SELECT count(*) FROM %I.pay_run_signoffs
     WHERE company_id = $1 AND pay_run_id = $2', TG_TABLE_SCHEMA)
    INTO signed USING NEW.company_id, NEW.pay_run_id;
  IF NEW.step <> signed + 1 OR NEW.step > steps THEN
    RAISE EXCEPTION 'step % is out of order (% signed, % steps)',
      NEW.step, signed, steps;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER pay_run_signoffs_guard
  BEFORE INSERT ON pay_run_signoffs
  FOR EACH ROW EXECUTE FUNCTION pay_run_signoffs_guard();

-- A run with a chain is approved only by its last signature: every step
-- signed, and the approver is the person who signed the last step. The
-- chain itself never changes once set.
CREATE FUNCTION pay_runs_chain_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
DECLARE
  signed integer;
  last_signer uuid;
BEGIN
  IF OLD.chain IS NOT NULL AND NEW.chain IS DISTINCT FROM OLD.chain THEN
    RAISE EXCEPTION 'the chain of pay run % does not change', OLD.id;
  END IF;
  IF NEW.status = 'approved' AND NEW.chain IS NOT NULL THEN
    EXECUTE format(
      'SELECT count(*), (max(signed_by::text) FILTER (WHERE step
         = jsonb_array_length($3)))::uuid FROM %I.pay_run_signoffs
       WHERE company_id = $1 AND pay_run_id = $2', TG_TABLE_SCHEMA)
      INTO signed, last_signer
      USING NEW.company_id, NEW.id, NEW.chain;
    IF signed <> jsonb_array_length(NEW.chain)
       OR last_signer IS DISTINCT FROM NEW.approved_by THEN
      RAISE EXCEPTION 'pay run % is not signed through its chain', NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER pay_runs_chain_guard
  BEFORE UPDATE ON pay_runs
  FOR EACH ROW EXECUTE FUNCTION pay_runs_chain_guard();

ALTER TABLE pay_run_chain_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_run_chain_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE pay_run_signoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_run_signoffs FORCE ROW LEVEL SECURITY;
CREATE POLICY pay_run_chain_versions_tenant ON pay_run_chain_versions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY pay_run_signoffs_tenant ON pay_run_signoffs
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT ON pay_run_chain_versions, pay_run_signoffs
  TO payroll_app;
