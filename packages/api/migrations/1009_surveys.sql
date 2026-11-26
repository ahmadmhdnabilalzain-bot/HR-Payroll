-- Plan 10 Task 9: pulse surveys (Rulings 15 to 18). Responses carry
-- no employee, user or time; participation (who answered, to stop a
-- second answer) is a separate table without time. Both are insert
-- and select only. Response ids are random, never sequential.

CREATE TABLE surveys (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  title text NOT NULL,
  questions jsonb NOT NULL,
  audience jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'open', 'closed')),
  closes_on date,
  min_group_size integer,
  invited_count integer,
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  opened_at timestamptz,
  closed_at timestamptz,
  UNIQUE (company_id, id)
);

CREATE TABLE survey_invitees (
  company_id uuid NOT NULL REFERENCES companies (id),
  survey_id uuid NOT NULL,
  employee_id uuid NOT NULL,
  PRIMARY KEY (survey_id, employee_id),
  FOREIGN KEY (company_id, survey_id) REFERENCES surveys (company_id, id)
);

CREATE TABLE survey_participation (
  company_id uuid NOT NULL REFERENCES companies (id),
  survey_id uuid NOT NULL,
  employee_id uuid NOT NULL,
  PRIMARY KEY (survey_id, employee_id),
  FOREIGN KEY (company_id, survey_id) REFERENCES surveys (company_id, id)
);

CREATE TABLE survey_responses (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  survey_id uuid NOT NULL,
  group_key text NOT NULL,
  answers jsonb NOT NULL,
  FOREIGN KEY (company_id, survey_id) REFERENCES surveys (company_id, id)
);

ALTER TABLE surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE surveys FORCE ROW LEVEL SECURITY;
ALTER TABLE survey_invitees ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_invitees FORCE ROW LEVEL SECURITY;
ALTER TABLE survey_participation ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_participation FORCE ROW LEVEL SECURITY;
ALTER TABLE survey_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_responses FORCE ROW LEVEL SECURITY;

CREATE POLICY surveys_tenant ON surveys
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY survey_invitees_tenant ON survey_invitees
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY survey_participation_tenant ON survey_participation
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY survey_responses_tenant ON survey_responses
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON surveys TO payroll_app;
GRANT SELECT, INSERT ON survey_invitees TO payroll_app;
GRANT SELECT, INSERT ON survey_participation TO payroll_app;
GRANT SELECT, INSERT ON survey_responses TO payroll_app;
