-- Plan 10 Task 3: objectives, KPIs (key results) and KPI readings.
-- Values are decimals scaled by 10^4 (int8). Readings are append
-- only (insert and select). No pay fields, no ratings.

CREATE TABLE objectives (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  title text NOT NULL,
  description text,
  level text NOT NULL CHECK (level IN ('company', 'department',
    'employee')),
  department_id uuid,
  employee_id uuid,
  owner_employee_id uuid,
  year integer NOT NULL,
  quarter integer CHECK (quarter BETWEEN 1 AND 4),
  parent_id uuid,
  status text NOT NULL CHECK (status IN ('active', 'achieved', 'dropped')),
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, department_id)
    REFERENCES departments (company_id, id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id),
  FOREIGN KEY (company_id, owner_employee_id)
    REFERENCES employees (company_id, id),
  FOREIGN KEY (company_id, parent_id) REFERENCES objectives (company_id, id)
);

CREATE TABLE kpis (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  title text NOT NULL,
  unit text NOT NULL,
  direction text NOT NULL CHECK (direction IN ('increase', 'decrease')),
  baseline_scaled int8 NOT NULL,
  target_scaled int8 NOT NULL,
  owner_employee_id uuid NOT NULL,
  objective_id uuid,
  goal_id uuid,
  year integer NOT NULL,
  quarter integer CHECK (quarter BETWEEN 1 AND 4),
  status text NOT NULL CHECK (status IN ('active', 'achieved', 'dropped')),
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, owner_employee_id)
    REFERENCES employees (company_id, id),
  FOREIGN KEY (company_id, objective_id)
    REFERENCES objectives (company_id, id),
  FOREIGN KEY (company_id, goal_id) REFERENCES goals (company_id, id)
);

CREATE TABLE kpi_readings (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  kpi_id uuid NOT NULL,
  value_scaled int8 NOT NULL,
  as_of date NOT NULL,
  note text,
  author_user_id uuid NOT NULL REFERENCES users (id),
  at timestamptz NOT NULL,
  FOREIGN KEY (company_id, kpi_id) REFERENCES kpis (company_id, id)
);

ALTER TABLE objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE objectives FORCE ROW LEVEL SECURITY;
ALTER TABLE kpis ENABLE ROW LEVEL SECURITY;
ALTER TABLE kpis FORCE ROW LEVEL SECURITY;
ALTER TABLE kpi_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE kpi_readings FORCE ROW LEVEL SECURITY;

CREATE POLICY objectives_tenant ON objectives
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY kpis_tenant ON kpis
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY kpi_readings_tenant ON kpi_readings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON objectives TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON kpis TO payroll_app;
GRANT SELECT, INSERT ON kpi_readings TO payroll_app;
