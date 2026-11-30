-- Attendance device punches: normalised punches from biometric, card
-- and kiosk readers, each waiting as 'awaiting-match' until HR matches
-- it to a person or declines it. The same device, badge and time is
-- kept once (the unique key is the duplicate check).

CREATE TABLE device_punches (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  device_code text NOT NULL CHECK (device_code ~ '^[A-Z0-9][A-Z0-9-]{1,31}$'),
  badge text NOT NULL CHECK (badge ~ '^[A-Z0-9]{1,20}$'),
  badge_key text NOT NULL,
  at timestamptz NOT NULL,
  direction text CHECK (direction IN ('in', 'out')),
  status text NOT NULL
    CHECK (status IN ('awaiting-match', 'matched', 'declined')),
  employee_id uuid,
  decline_reason text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  UNIQUE (company_id, device_code, badge_key, at),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id),
  CHECK ((status = 'matched') = (employee_id IS NOT NULL)),
  CHECK ((status = 'declined') = (decline_reason IS NOT NULL))
);

CREATE INDEX device_punches_status ON device_punches (company_id, status);

ALTER TABLE device_punches ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_punches FORCE ROW LEVEL SECURITY;
CREATE POLICY device_punches_tenant ON device_punches
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT, UPDATE ON device_punches TO payroll_app;
