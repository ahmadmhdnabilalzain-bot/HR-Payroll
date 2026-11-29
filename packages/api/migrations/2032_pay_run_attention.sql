-- Pay run attention items and company payroll settings (LEDGER 24bo).
--
-- 1. The payroll policy gains five company settings. Each has a default
--    that keeps the earlier behaviour except where the owner's ruling
--    fixes one (24bj items 2, 4, 8).
-- 2. A run keeps the people it could not compute (named, with the
--    missing input) beside the people it did compute.
-- 3. A person's unexplained absence gets a recorded decision.

ALTER TABLE payroll_policy_versions
  ADD COLUMN no_account_policy text NOT NULL DEFAULT 'hold'
    CHECK (no_account_policy IN ('hold', 'manual', 'pay-next-month')),
  ADD COLUMN cutoff_day integer
    CHECK (cutoff_day IS NULL OR cutoff_day BETWEEN 1 AND 28),
  ADD COLUMN one_off_cap_fils bigint
    CHECK (one_off_cap_fils IS NULL OR one_off_cap_fils >= 0),
  ADD COLUMN unjustified_deduction_days integer NOT NULL DEFAULT 1
    CHECK (unjustified_deduction_days BETWEEN 1 AND 5),
  ADD COLUMN accounts_policy text NOT NULL DEFAULT 'uae'
    CHECK (accounts_policy IN ('uae', 'any'));

-- People of a draft that could not be computed: [{employeeId, code,
-- missing: [name, ...]}]. Names and codes only, never an amount. A run
-- with any of them is not signed off.
ALTER TABLE pay_runs
  ADD COLUMN uncomputed jsonb NOT NULL DEFAULT '[]'
    CHECK (jsonb_typeof(uncomputed) = 'array'),
  -- Items the run shows its signers: [{code, level: stop | review,
  -- count, amount?}]. Counts and codes only. Written when the run is
  -- made and again when it is approved (the posting outcome).
  ADD COLUMN attention jsonb NOT NULL DEFAULT '[]'
    CHECK (jsonb_typeof(attention) = 'array');

-- A decision on one unexplained absence day: the day was justified
-- leave, unpaid leave, or an unjustified absence (priced by the
-- company's policy). Insert-only and versioned: the highest version of
-- a day stands, and every earlier one stays on record.
CREATE TABLE pay_absence_decisions (
  company_id uuid NOT NULL REFERENCES companies (id),
  employee_id uuid NOT NULL,
  date date NOT NULL,
  version integer NOT NULL CHECK (version >= 1),
  decision text NOT NULL
    CHECK (decision IN ('justified-leave', 'unpaid-leave', 'unjustified')),
  decided_by uuid NOT NULL,
  decided_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, employee_id, date, version),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id)
);
ALTER TABLE pay_absence_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_absence_decisions FORCE ROW LEVEL SECURITY;
CREATE POLICY pay_absence_decisions_tenant ON pay_absence_decisions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT ON pay_absence_decisions TO payroll_app;
