-- Pay computation (LEDGER 24av). The pay run now computes each person's
-- pay through the engine from stored records. Three kinds of record are
-- new: a person's pay terms, deductions and loans (with the amounts
-- taken by approved runs), and the run's own computed totals.

-- Terms the engine needs that the employee row does not carry. A row
-- is HR's statement of the terms; no row means "not stated", and the
-- run names it only when the person has sick days (probation end) or
-- overtime or rest-day work (hours a day, shift worker).
CREATE TABLE employee_pay_terms (
  company_id uuid NOT NULL REFERENCES companies (id),
  employee_id uuid NOT NULL,
  probation_end_date date,
  normal_hours_per_day integer NOT NULL
    CHECK (normal_hours_per_day BETWEEN 1 AND 24),
  shift_worker boolean NOT NULL,
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, employee_id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id)
);

-- Deductions and loans. Amount, instalment and consent never change
-- after the row is written; the only update is open -> cancelled.
-- What is left is the amount less what approved runs took.
CREATE TABLE pay_deductions (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  employee_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('loan', 'overpayment', 'violation',
    'damage', 'court-debt', 'scheme')),
  -- The engine's reference rule: 1 to 20 letters, digits or hyphens.
  ref text NOT NULL CHECK (ref ~ '^[A-Za-z0-9-]{1,20}$'
    AND lower(ref) <> 'gpssa'),
  amount_fils bigint NOT NULL CHECK (amount_fils >= 1),
  instalment_fils bigint CHECK (instalment_fils >= 1),
  consent_on_file boolean NOT NULL,
  status text NOT NULL CHECK (status IN ('open', 'cancelled')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  cancelled_by uuid,
  cancelled_at timestamptz,
  UNIQUE (company_id, id),
  UNIQUE (company_id, employee_id, ref),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id),
  CONSTRAINT pay_deductions_instalment CHECK (
    (kind = 'loan') = (instalment_fils IS NOT NULL)),
  CONSTRAINT pay_deductions_cancel CHECK (
    (status = 'cancelled') = (cancelled_at IS NOT NULL) AND
    (status = 'cancelled') = (cancelled_by IS NOT NULL))
);

CREATE FUNCTION pay_deductions_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF OLD.status <> 'open' THEN
    RAISE EXCEPTION 'deduction % is %, not open', OLD.id, OLD.status;
  END IF;
  IF NEW.amount_fils <> OLD.amount_fils OR NEW.kind <> OLD.kind
     OR NEW.ref <> OLD.ref OR NEW.employee_id <> OLD.employee_id
     OR NEW.consent_on_file <> OLD.consent_on_file
     OR NEW.instalment_fils IS DISTINCT FROM OLD.instalment_fils THEN
    RAISE EXCEPTION 'a deduction keeps its person, kind, ref and amounts';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER pay_deductions_guard
  BEFORE UPDATE ON pay_deductions
  FOR EACH ROW EXECUTE FUNCTION pay_deductions_guard();

-- What an approved run took, once per deduction and run. Written in the
-- approving transaction, never for a draft; no update, no delete.
CREATE TABLE pay_deduction_takes (
  company_id uuid NOT NULL REFERENCES companies (id),
  deduction_id uuid NOT NULL,
  pay_run_id uuid NOT NULL,
  taken_fils bigint NOT NULL CHECK (taken_fils >= 0),
  PRIMARY KEY (deduction_id, pay_run_id),
  FOREIGN KEY (company_id, deduction_id)
    REFERENCES pay_deductions (company_id, id),
  FOREIGN KEY (company_id, pay_run_id)
    REFERENCES pay_runs (company_id, id)
);

-- A run's computed totals, set when it is made (null = an older run:
-- gross as entered, net equal to gross). `net` is the salary net,
-- outside reimbursements; held is the part left out of the file for
-- want of an account.
ALTER TABLE pay_runs
  ADD COLUMN net bigint CHECK (net >= 0),
  ADD COLUMN held_count integer CHECK (held_count >= 0),
  ADD COLUMN held_net bigint CHECK (held_net >= 0),
  ADD COLUMN time_inputs text
    CHECK (time_inputs IN ('none-recorded', 'timesheets')),
  ADD COLUMN not_computed text[];

ALTER TABLE employee_pay_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_pay_terms FORCE ROW LEVEL SECURITY;
ALTER TABLE pay_deductions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_deductions FORCE ROW LEVEL SECURITY;
ALTER TABLE pay_deduction_takes ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_deduction_takes FORCE ROW LEVEL SECURITY;

CREATE POLICY employee_pay_terms_tenant ON employee_pay_terms
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY pay_deductions_tenant ON pay_deductions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY pay_deduction_takes_tenant ON pay_deduction_takes
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON employee_pay_terms, pay_deductions
  TO payroll_app;
GRANT SELECT, INSERT ON pay_deduction_takes TO payroll_app;

-- The company's payroll policy, versioned (LEDGER 24av). Insert-only:
-- a change is a new version; a run freezes the version it used. No
-- row means the defaults (no threshold, whole minutes), which change
-- nothing in what the engine computes.
CREATE TABLE payroll_policy_versions (
  company_id uuid NOT NULL REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  overtime_min_minutes integer NOT NULL
    CHECK (overtime_min_minutes BETWEEN 0 AND 240),
  overtime_round_minutes integer NOT NULL
    CHECK (overtime_round_minutes BETWEEN 1 AND 60),
  overtime_rounding text NOT NULL
    CHECK (overtime_rounding IN ('down', 'nearest', 'up')),
  set_by uuid NOT NULL,
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, version)
);
ALTER TABLE payroll_policy_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_policy_versions FORCE ROW LEVEL SECURITY;
CREATE POLICY payroll_policy_versions_tenant ON payroll_policy_versions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT ON payroll_policy_versions TO payroll_app;
