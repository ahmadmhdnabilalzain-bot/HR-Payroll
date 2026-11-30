-- The day-justification store (LEDGER 24bl, 24bj item 8): one record
-- per employee day and kind (late, absence, short) holding the reason,
-- who wrote it, when, and HR's decision. Only an accepted record takes
-- the day out of the warning and absence counts. Records are never
-- deleted; a declined one stays and the day may be justified again.

CREATE TABLE day_justifications (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  employee_id uuid NOT NULL,
  day date NOT NULL,
  fact_kind text NOT NULL CHECK (fact_kind IN ('late', 'absence',
    'short')),
  reason text NOT NULL CHECK (length(btrim(reason)) > 0),
  status text NOT NULL CHECK (status IN ('submitted', 'accepted',
    'declined')),
  submitted_by uuid NOT NULL REFERENCES users (id),
  submitted_by_role text NOT NULL,
  submitted_at timestamptz NOT NULL,
  decided_by uuid REFERENCES users (id),
  decided_at timestamptz,
  decision_note text,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id)
);
-- One live record per day and kind; a declined one does not block.
CREATE UNIQUE INDEX day_justifications_live ON day_justifications
  (company_id, employee_id, day, fact_kind) WHERE status <> 'declined';
CREATE INDEX day_justifications_day ON day_justifications
  (company_id, employee_id, day);

ALTER TABLE day_justifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE day_justifications FORCE ROW LEVEL SECURITY;
CREATE POLICY day_justifications_tenant ON day_justifications
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT, UPDATE ON day_justifications TO payroll_app;
