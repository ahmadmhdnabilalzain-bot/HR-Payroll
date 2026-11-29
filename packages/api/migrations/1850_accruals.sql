-- Finance slice E (spec 3.4, 3.6, slice E): month-end accruals and
-- provisions on the posting rules engine.
--
--   * five new posting events (provision movement, the actuarial
--     difference, payroll accrual, prepaid release, accrued expense);
--   * the tenant's accrual method, versioned and append-only (no silent
--     default: no row means the accrual run is blocked);
--   * one month end per entity and month (prepare, sign off, book), with
--     the per-person closing balances sealed with the company key (pay
--     data) and the totals in the clear for the tie-out to 2210, 2220;
--   * provision releases: what a leaver's settlement clears, written in
--     the approving transaction so a later run never accrues it again;
--   * prepaid and accrued expense schedules (two people to activate)
--     and the once-per-month record of what each posted.
--
-- Every new table: tenant RLS, no DELETE grant, column-level UPDATE.

-- Both event lists below are the union of 1809 (bill events) and this
-- file, so a database that already holds a bill event or a bill rule
-- upgrades cleanly. Migration 1851 states the same lists again.
ALTER TABLE posting_rule_versions
  DROP CONSTRAINT posting_rule_versions_event_check;
ALTER TABLE posting_rule_versions
  ADD CONSTRAINT posting_rule_versions_event_check CHECK (event IN (
    'pay-run', 'pay-run-correction', 'final-settlement', 'bill',
    'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual'));
ALTER TABLE posting_events DROP CONSTRAINT posting_events_event_check;
ALTER TABLE posting_events ADD CONSTRAINT posting_events_event_check
  CHECK (event IN ('pay-run', 'pay-run-correction', 'final-settlement',
    'bill', 'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual'));

CREATE TABLE accrual_methods (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  version integer NOT NULL CHECK (version >= 1),
  method text NOT NULL CHECK (method IN ('statutory-entitlement',
    'accrue-from-joining', 'actuarial-supplied')),
  set_by uuid NOT NULL,
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, entity_id, version),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id)
);
CREATE TRIGGER accrual_methods_append_only
  BEFORE UPDATE OR DELETE ON accrual_methods
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- One prepared month end per entity and month: the dry run, kept. It
-- moves prepared -> signed-off (a second person) -> booked, or to
-- declined; only a booked run is a balance. The figures never change
-- after the prepare (the hash binds them); only the decision moves.
CREATE TABLE month_end_runs (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  period_year smallint NOT NULL CHECK (period_year BETWEEN 2000 AND 2200),
  period_month smallint NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  method text CHECK (method IN ('statutory-entitlement',
    'accrue-from-joining', 'actuarial-supplied')),
  -- The figure the auditor supplied (actuarial method only).
  supplied_gratuity bigint CHECK (supplied_gratuity >= 0),
  gratuity_opening bigint NOT NULL,
  gratuity_closing bigint NOT NULL CHECK (gratuity_closing >= 0),
  leave_opening bigint NOT NULL,
  leave_closing bigint NOT NULL CHECK (leave_closing >= 0),
  -- The actuarial figure less the computed entitlement (may be below 0).
  adjustment_closing bigint NOT NULL DEFAULT 0,
  plan_hash text NOT NULL CHECK (plan_hash ~ '^[0-9a-f]{64}$'),
  -- Closing balance by person, sealed with the company key.
  detail_enc text NOT NULL,
  status text NOT NULL DEFAULT 'prepared' CHECK (status IN ('prepared',
    'signed-off', 'booked', 'declined')),
  prepared_by uuid NOT NULL,
  prepared_at timestamptz NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  step_up_checked boolean NOT NULL DEFAULT false,
  booked_by uuid,
  booked_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  CHECK (decided_by IS NULL OR decided_by <> prepared_by),
  CHECK (status NOT IN ('signed-off', 'booked') OR
    (decided_by IS NOT NULL AND step_up_checked)),
  CHECK ((status = 'booked') = (booked_by IS NOT NULL))
);
CREATE UNIQUE INDEX month_end_runs_one_live
  ON month_end_runs (company_id, entity_id, period_year, period_month)
  WHERE status <> 'declined';

CREATE FUNCTION month_end_runs_move() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'prepared' OR NEW.decided_by IS NOT NULL
      OR NEW.decided_at IS NOT NULL OR NEW.step_up_checked
      OR NEW.booked_by IS NOT NULL OR NEW.booked_at IS NOT NULL THEN
      RAISE EXCEPTION 'a month end starts as prepared and undecided';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.entity_id <> OLD.entity_id
    OR NEW.period_year <> OLD.period_year
    OR NEW.period_month <> OLD.period_month
    OR NEW.method IS DISTINCT FROM OLD.method
    OR NEW.supplied_gratuity IS DISTINCT FROM OLD.supplied_gratuity
    OR NEW.gratuity_opening <> OLD.gratuity_opening
    OR NEW.gratuity_closing <> OLD.gratuity_closing
    OR NEW.leave_opening <> OLD.leave_opening
    OR NEW.leave_closing <> OLD.leave_closing
    OR NEW.adjustment_closing <> OLD.adjustment_closing
    OR NEW.plan_hash <> OLD.plan_hash OR NEW.detail_enc <> OLD.detail_enc
    OR NEW.prepared_by <> OLD.prepared_by THEN
    RAISE EXCEPTION 'a prepared month end keeps its figures: prepare '
      'a new one';
  END IF;
  IF NOT ((OLD.status = 'prepared' AND NEW.status IN ('signed-off',
      'declined'))
    OR (OLD.status = 'signed-off' AND NEW.status IN ('booked',
      'declined'))) THEN
    RAISE EXCEPTION 'a month end cannot move from % to %', OLD.status,
      NEW.status;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER month_end_runs_start
  BEFORE INSERT ON month_end_runs
  FOR EACH ROW EXECUTE FUNCTION month_end_runs_move();
CREATE TRIGGER month_end_runs_move
  BEFORE UPDATE ON month_end_runs
  FOR EACH ROW EXECUTE FUNCTION month_end_runs_move();
CREATE TRIGGER month_end_runs_no_delete
  BEFORE DELETE ON month_end_runs
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

CREATE TABLE provision_releases (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  source_id text NOT NULL CHECK (source_id ~ '^[A-Za-z0-9._:-]{1,80}$'),
  -- The run whose closing balances this release was taken against.
  run_id uuid,
  -- Held balance by person, sealed with the company key: a settlement
  -- is one person, so no figure of it sits in the clear.
  detail_enc text NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, entity_id, source_id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  FOREIGN KEY (company_id, run_id)
    REFERENCES month_end_runs (company_id, id)
);
CREATE TRIGGER provision_releases_append_only
  BEFORE UPDATE OR DELETE ON provision_releases
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

CREATE TABLE expense_schedules (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('prepaid', 'accrued')),
  klass text NOT NULL CHECK (klass IN ('software', 'medical-insurance',
    'vehicle-insurance', 'government-fees', 'professional-fees')),
  amount bigint NOT NULL CHECK (amount > 0),
  start_period text NOT NULL CHECK (start_period ~
    '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  months integer NOT NULL CHECK (months BETWEEN 1 AND 120),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1
    AND 120),
  status text NOT NULL DEFAULT 'prepared' CHECK (status IN ('prepared',
    'active', 'cancelled')),
  prepared_by uuid NOT NULL,
  prepared_at timestamptz NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  CHECK (decided_by IS NULL OR decided_by <> prepared_by),
  CHECK ((status = 'prepared') = (decided_by IS NULL))
);

CREATE FUNCTION expense_schedules_move() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'prepared' OR NEW.decided_by IS NOT NULL
      OR NEW.decided_at IS NOT NULL THEN
      RAISE EXCEPTION 'a schedule starts as prepared and undecided';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.entity_id <> OLD.entity_id OR NEW.kind <> OLD.kind
    OR NEW.klass <> OLD.klass OR NEW.amount <> OLD.amount
    OR NEW.start_period <> OLD.start_period OR NEW.months <> OLD.months
    OR NEW.description <> OLD.description
    OR NEW.prepared_by <> OLD.prepared_by THEN
    RAISE EXCEPTION 'a schedule keeps its terms: prepare a new one';
  END IF;
  IF NOT ((OLD.status = 'prepared' AND NEW.status IN ('active',
      'cancelled'))
    OR (OLD.status = 'active' AND NEW.status = 'cancelled')) THEN
    RAISE EXCEPTION 'a schedule cannot move from % to %', OLD.status,
      NEW.status;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER expense_schedules_start
  BEFORE INSERT ON expense_schedules
  FOR EACH ROW EXECUTE FUNCTION expense_schedules_move();
CREATE TRIGGER expense_schedules_move
  BEFORE UPDATE ON expense_schedules
  FOR EACH ROW EXECUTE FUNCTION expense_schedules_move();
CREATE TRIGGER expense_schedules_no_delete
  BEFORE DELETE ON expense_schedules
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- What each schedule posted in each month: once, whatever happens.
CREATE TABLE schedule_postings (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  schedule_id uuid NOT NULL,
  period_year smallint NOT NULL,
  period_month smallint NOT NULL,
  amount bigint NOT NULL CHECK (amount > 0),
  run_id uuid NOT NULL,
  PRIMARY KEY (company_id, schedule_id, period_year, period_month),
  FOREIGN KEY (company_id, schedule_id)
    REFERENCES expense_schedules (company_id, id),
  FOREIGN KEY (company_id, run_id)
    REFERENCES month_end_runs (company_id, id)
);
CREATE TRIGGER schedule_postings_append_only
  BEFORE UPDATE OR DELETE ON schedule_postings
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['accrual_methods', 'month_end_runs',
    'provision_releases', 'expense_schedules', 'schedule_postings'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (company_id = '
      'app_company_id()) WITH CHECK (company_id = app_company_id())',
      t || '_tenant', t);
    EXECUTE format('GRANT SELECT, INSERT ON %I TO payroll_app', t);
  END LOOP;
END
$$;
GRANT UPDATE (status, decided_by, decided_at) ON expense_schedules
  TO payroll_app;
GRANT UPDATE (status, decided_by, decided_at, step_up_checked,
  booked_by, booked_at) ON month_end_runs TO payroll_app;
