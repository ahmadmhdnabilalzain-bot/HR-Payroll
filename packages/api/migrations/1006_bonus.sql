-- Plan 10 Task 6: bonus plans (company plan values, not salary) and
-- bonus proposals. Proposal amounts, traces and reasons are sealed in
-- body_enc. No pay run reads these tables (source-scan test); a
-- proposal is marked included only against an approved run's line.

CREATE TABLE bonus_plans (
  company_id uuid NOT NULL REFERENCES companies (id),
  cycle_id uuid PRIMARY KEY,
  body jsonb NOT NULL,
  locked boolean NOT NULL DEFAULT false,
  updated_by uuid NOT NULL REFERENCES users (id),
  updated_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, cycle_id)
    REFERENCES appraisal_cycles (company_id, id)
);

CREATE TABLE bonus_proposals (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  cycle_id uuid NOT NULL,
  appraisal_id uuid NOT NULL UNIQUE,
  employee_id uuid NOT NULL,
  rating integer NOT NULL,
  body_enc text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('plan', 'edited')),
  status text NOT NULL CHECK (status IN ('proposed', 'approved',
    'rejected', 'included')),
  pay_code text NOT NULL,
  pay_year integer NOT NULL,
  pay_month integer NOT NULL CHECK (pay_month BETWEEN 1 AND 12),
  proposed_by uuid NOT NULL REFERENCES users (id),
  edited_by uuid REFERENCES users (id),
  approved_by uuid REFERENCES users (id),
  approved_at timestamptz,
  rejected_by uuid REFERENCES users (id),
  pay_run_id uuid,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, pay_code),
  FOREIGN KEY (company_id, cycle_id)
    REFERENCES appraisal_cycles (company_id, id),
  FOREIGN KEY (company_id, appraisal_id)
    REFERENCES appraisals (company_id, id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id)
);

ALTER TABLE bonus_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE bonus_plans FORCE ROW LEVEL SECURITY;
ALTER TABLE bonus_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE bonus_proposals FORCE ROW LEVEL SECURITY;

CREATE POLICY bonus_plans_tenant ON bonus_plans
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY bonus_proposals_tenant ON bonus_proposals
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON bonus_plans TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON bonus_proposals TO payroll_app;
