-- Sanctions as case outcomes (Decree-Law 33/2021 Art 39(1)(c), (d),
-- (g)): deduction, suspension and dismissal are RECORDED here, never
-- applied. The deduction cap is "asked for": HR enters it and the
-- table keeps who and when; only structural bounds are checked (the
-- research leaves the 5-day and 5% limits open). Suspension is
-- checked against the maximum quoted from Art 39(1)(d) in the engine.
-- Nothing here holds an amount of money.

CREATE TABLE warning_sanction_limits (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  deduction_cap_days integer
    CHECK (deduction_cap_days BETWEEN 1 AND 31),
  deduction_cap_percent numeric(5, 2)
    CHECK (deduction_cap_percent BETWEEN 0.01 AND 100),
  version integer NOT NULL CHECK (version >= 1),
  entered_by uuid NOT NULL REFERENCES users (id),
  entered_at timestamptz NOT NULL
);

CREATE TABLE warning_sanctions (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  case_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('deduction', 'suspension',
    'dismissal')),
  days integer CHECK (days BETWEEN 1 AND 366),
  check_status text NOT NULL CHECK (check_status IN ('checked',
    'not-computed', 'not-applicable')),
  limit_days integer,
  limit_source text CHECK (limit_source IN ('quoted-law',
    'entered-by-hr')),
  check_reason text,
  note text,
  entered_by uuid NOT NULL REFERENCES users (id),
  entered_at timestamptz NOT NULL,
  UNIQUE (company_id, case_id),
  FOREIGN KEY (company_id, case_id)
    REFERENCES warning_cases (company_id, id)
);

ALTER TABLE warning_sanction_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE warning_sanction_limits FORCE ROW LEVEL SECURITY;
ALTER TABLE warning_sanctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE warning_sanctions FORCE ROW LEVEL SECURITY;

CREATE POLICY warning_sanction_limits_tenant ON warning_sanction_limits
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY warning_sanctions_tenant ON warning_sanctions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON warning_sanction_limits TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON warning_sanctions TO payroll_app;
