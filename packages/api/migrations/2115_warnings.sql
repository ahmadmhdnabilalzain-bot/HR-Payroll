-- Warnings from attendance (LEDGER 24ce): one settings row per company
-- (the rules, the ladder, the wording), the cases HR books and their
-- events. A case is never deleted: a decline is a case and a taken-back
-- letter stays in the history. Events and the counter are append or
-- bump only. Free text (statement, grievance, reason, letter) lives
-- here and never in the audit trail.

CREATE TABLE warning_settings (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  rules jsonb NOT NULL,
  ladder jsonb NOT NULL,
  ladder_days integer NOT NULL CHECK (ladder_days BETWEEN 1 AND 3650),
  standard_minutes integer NOT NULL CHECK (standard_minutes
    BETWEEN 60 AND 1440),
  discover_days integer NOT NULL CHECK (discover_days BETWEEN 1 AND 365),
  impose_days integer NOT NULL CHECK (impose_days BETWEEN 1 AND 365),
  templates jsonb NOT NULL,
  updated_by uuid NOT NULL REFERENCES users (id),
  updated_at timestamptz NOT NULL
);

CREATE TABLE warning_counters (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  last_number integer NOT NULL CHECK (last_number >= 0)
);

CREATE TABLE warning_cases (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  reference text NOT NULL,
  employee_id uuid NOT NULL,
  rule_id text NOT NULL CHECK (rule_id IN ('late', 'absence', 'short',
    'manual')),
  rung text NOT NULL CHECK (rung IN ('caution', 'warning')),
  next_rung text CHECK (next_rung IN ('caution', 'warning')),
  ladder_ended boolean NOT NULL,
  evidence jsonb NOT NULL,
  threshold integer NOT NULL CHECK (threshold >= 0),
  window_days integer NOT NULL CHECK (window_days >= 0),
  status text NOT NULL CHECK (status IN ('declined', 'booked', 'issued',
    'revoked')),
  booked_on date NOT NULL,
  booked_by uuid NOT NULL REFERENCES users (id),
  letter_en text NOT NULL,
  letter_ar text NOT NULL,
  edited boolean NOT NULL DEFAULT false,
  reason text NOT NULL DEFAULT '',
  statement_text text,
  statement_on date,
  statement_by uuid REFERENCES users (id),
  statement_for_person boolean,
  issued_on date,
  issued_by uuid REFERENCES users (id),
  grievance_text text,
  grievance_on date,
  grievance_by uuid REFERENCES users (id),
  outcome_text text,
  outcome_on date,
  outcome_by uuid REFERENCES users (id),
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  UNIQUE (company_id, reference),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id)
);
CREATE INDEX warning_cases_employee ON warning_cases
  (company_id, employee_id);

CREATE TABLE warning_case_events (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  case_id uuid NOT NULL,
  seq integer NOT NULL,
  kind text NOT NULL CHECK (kind IN ('booked', 'declined', 'statement',
    'letter', 'sanction', 'issued', 'grievance', 'answered', 'revoked')),
  on_date date NOT NULL,
  by_user uuid NOT NULL REFERENCES users (id),
  at timestamptz NOT NULL,
  UNIQUE (company_id, case_id, seq),
  FOREIGN KEY (company_id, case_id)
    REFERENCES warning_cases (company_id, id)
);

ALTER TABLE warning_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE warning_settings FORCE ROW LEVEL SECURITY;
ALTER TABLE warning_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE warning_counters FORCE ROW LEVEL SECURITY;
ALTER TABLE warning_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE warning_cases FORCE ROW LEVEL SECURITY;
ALTER TABLE warning_case_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE warning_case_events FORCE ROW LEVEL SECURITY;

CREATE POLICY warning_settings_tenant ON warning_settings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY warning_counters_tenant ON warning_counters
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY warning_cases_tenant ON warning_cases
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY warning_case_events_tenant ON warning_case_events
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON warning_settings TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON warning_counters TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON warning_cases TO payroll_app;
GRANT SELECT, INSERT ON warning_case_events TO payroll_app;
