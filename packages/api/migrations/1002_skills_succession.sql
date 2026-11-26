-- Plan 10 Task 2: skills, employee skill levels (self and confirmed
-- kept apart) and succession plans. Readiness is typed by HR; no
-- column scores a person. No deletes: skills retire, plans archive,
-- the candidate list is a column replaced whole.

CREATE TABLE skills (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  name text NOT NULL,
  name_ar text,
  category text,
  status text NOT NULL CHECK (status IN ('active', 'retired')),
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id)
);
CREATE UNIQUE INDEX skills_name ON skills (company_id, lower(name));

CREATE TABLE employee_skills (
  company_id uuid NOT NULL REFERENCES companies (id),
  employee_id uuid NOT NULL,
  skill_id uuid NOT NULL,
  self_level integer,
  confirmed_level integer,
  confirmed_by uuid REFERENCES users (id),
  note text,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (employee_id, skill_id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id),
  FOREIGN KEY (company_id, skill_id) REFERENCES skills (company_id, id)
);

CREATE TABLE succession_plans (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  title text NOT NULL,
  incumbent_employee_id uuid,
  department_id uuid,
  required_skills jsonb NOT NULL,
  candidates jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('active', 'archived')),
  created_by uuid NOT NULL REFERENCES users (id),
  updated_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, incumbent_employee_id)
    REFERENCES employees (company_id, id),
  FOREIGN KEY (company_id, department_id)
    REFERENCES departments (company_id, id)
);

ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills FORCE ROW LEVEL SECURITY;
ALTER TABLE employee_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_skills FORCE ROW LEVEL SECURITY;
ALTER TABLE succession_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE succession_plans FORCE ROW LEVEL SECURITY;

CREATE POLICY skills_tenant ON skills
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY employee_skills_tenant ON employee_skills
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY succession_plans_tenant ON succession_plans
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON skills TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON employee_skills TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON succession_plans TO payroll_app;
