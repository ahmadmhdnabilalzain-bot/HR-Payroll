-- Plan 10 Task 8: the kudos feed (company-wide by design, Ruling 24).
-- No points, amounts or reactions; hiding is a status, never a delete.

CREATE TABLE kudos (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  author_user_id uuid NOT NULL REFERENCES users (id),
  author_employee_id uuid,
  message text NOT NULL,
  value text,
  status text NOT NULL CHECK (status IN ('visible', 'hidden')),
  hidden_by uuid REFERENCES users (id),
  hidden_reason text,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, author_employee_id)
    REFERENCES employees (company_id, id)
);
CREATE INDEX kudos_feed ON kudos (company_id, created_at DESC, id DESC);

CREATE TABLE kudos_recipients (
  company_id uuid NOT NULL REFERENCES companies (id),
  kudos_id uuid NOT NULL,
  employee_id uuid NOT NULL,
  PRIMARY KEY (kudos_id, employee_id),
  FOREIGN KEY (company_id, kudos_id) REFERENCES kudos (company_id, id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id)
);

ALTER TABLE kudos ENABLE ROW LEVEL SECURITY;
ALTER TABLE kudos FORCE ROW LEVEL SECURITY;
ALTER TABLE kudos_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE kudos_recipients FORCE ROW LEVEL SECURITY;

CREATE POLICY kudos_tenant ON kudos
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY kudos_recipients_tenant ON kudos_recipients
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON kudos TO payroll_app;
GRANT SELECT, INSERT ON kudos_recipients TO payroll_app;
