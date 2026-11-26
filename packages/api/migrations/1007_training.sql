-- Plan 10 Task 7: courses, company training rules (not law),
-- assignments (one open assignment per person and course) and
-- certifications. No deletes: statuses retire, cancel or supersede.

CREATE TABLE courses (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  title text NOT NULL,
  title_ar text,
  provider text,
  delivery_mode text NOT NULL CHECK (delivery_mode IN ('in-person',
    'online', 'on-the-job', 'external')),
  duration_hours integer,
  certificate_validity_months integer,
  status text NOT NULL CHECK (status IN ('active', 'retired')),
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id)
);

CREATE TABLE training_requirements (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  course_id uuid NOT NULL,
  audience jsonb NOT NULL,
  due_within_days integer NOT NULL,
  renew_every_months integer,
  status text NOT NULL CHECK (status IN ('active', 'retired')),
  created_on date NOT NULL,
  created_by uuid NOT NULL REFERENCES users (id),
  FOREIGN KEY (company_id, course_id) REFERENCES courses (company_id, id)
);

CREATE TABLE training_assignments (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  course_id uuid NOT NULL,
  employee_id uuid NOT NULL,
  status text NOT NULL CHECK (status IN ('assigned', 'in-progress',
    'completed', 'waived', 'cancelled')),
  due_date date,
  completed_on date,
  self_reported boolean NOT NULL DEFAULT false,
  verified_by uuid REFERENCES users (id),
  verified_at timestamptz,
  assigned_by uuid NOT NULL REFERENCES users (id),
  assigned_at timestamptz NOT NULL,
  waived_reason text,
  FOREIGN KEY (company_id, course_id) REFERENCES courses (company_id, id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id)
);
CREATE UNIQUE INDEX training_assignments_open ON training_assignments
  (company_id, employee_id, course_id)
  WHERE status IN ('assigned', 'in-progress');

CREATE TABLE certifications (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  employee_id uuid NOT NULL,
  name text NOT NULL,
  issuer text,
  course_id uuid,
  certificate_number text,
  issued_on date NOT NULL,
  expires_on date,
  expiry_derived boolean NOT NULL,
  status text NOT NULL CHECK (status IN ('active', 'superseded',
    'revoked')),
  verified_by uuid REFERENCES users (id),
  verified_at timestamptz,
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id),
  FOREIGN KEY (company_id, course_id) REFERENCES courses (company_id, id)
);

ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses FORCE ROW LEVEL SECURITY;
ALTER TABLE training_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_requirements FORCE ROW LEVEL SECURITY;
ALTER TABLE training_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_assignments FORCE ROW LEVEL SECURITY;
ALTER TABLE certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE certifications FORCE ROW LEVEL SECURITY;

CREATE POLICY courses_tenant ON courses
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY training_requirements_tenant ON training_requirements
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY training_assignments_tenant ON training_assignments
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY certifications_tenant ON certifications
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON courses TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON training_requirements TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON training_assignments TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON certifications TO payroll_app;
