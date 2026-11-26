-- Plan 10 Task 4: appraisal cycles, one appraisal per participant
-- (manager snapshotted at open), peer nominations and reviews. Review
-- answers are sealed with the company key; ratings stay plain
-- integers so calibration can count them (Ruling 10). No deletes:
-- nominations are marked removed.

CREATE TABLE appraisal_cycles (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  name text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'open', 'calibration',
    'closed')),
  rating_scale_id uuid NOT NULL,
  scale jsonb,
  self_review boolean NOT NULL,
  peer_review jsonb NOT NULL,
  questions jsonb NOT NULL,
  participants jsonb NOT NULL,
  due_dates jsonb NOT NULL,
  peer_min_count integer,
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  opened_at timestamptz,
  closed_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, rating_scale_id)
    REFERENCES rating_scales (company_id, id)
);

CREATE TABLE appraisals (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  cycle_id uuid NOT NULL,
  employee_id uuid NOT NULL,
  manager_employee_id uuid,
  UNIQUE (company_id, id),
  UNIQUE (cycle_id, employee_id),
  FOREIGN KEY (company_id, cycle_id)
    REFERENCES appraisal_cycles (company_id, id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id),
  FOREIGN KEY (company_id, manager_employee_id)
    REFERENCES employees (company_id, id)
);

CREATE TABLE appraisal_peers (
  company_id uuid NOT NULL REFERENCES companies (id),
  appraisal_id uuid NOT NULL,
  peer_employee_id uuid NOT NULL,
  status text NOT NULL CHECK (status IN ('active', 'removed')),
  PRIMARY KEY (appraisal_id, peer_employee_id),
  FOREIGN KEY (company_id, appraisal_id)
    REFERENCES appraisals (company_id, id),
  FOREIGN KEY (company_id, peer_employee_id)
    REFERENCES employees (company_id, id)
);

CREATE TABLE appraisal_reviews (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  appraisal_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('self', 'manager', 'peer')),
  author_user_id uuid NOT NULL REFERENCES users (id),
  author_employee_id uuid,
  status text NOT NULL CHECK (status IN ('draft', 'submitted')),
  answers_enc text NOT NULL,
  overall_rating integer,
  submitted_at timestamptz,
  FOREIGN KEY (company_id, appraisal_id)
    REFERENCES appraisals (company_id, id)
);
CREATE UNIQUE INDEX appraisal_reviews_one ON appraisal_reviews
  (appraisal_id, kind) WHERE kind IN ('self', 'manager');
CREATE UNIQUE INDEX appraisal_reviews_peer ON appraisal_reviews
  (appraisal_id, author_employee_id) WHERE kind = 'peer';

ALTER TABLE appraisal_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE appraisal_cycles FORCE ROW LEVEL SECURITY;
ALTER TABLE appraisals ENABLE ROW LEVEL SECURITY;
ALTER TABLE appraisals FORCE ROW LEVEL SECURITY;
ALTER TABLE appraisal_peers ENABLE ROW LEVEL SECURITY;
ALTER TABLE appraisal_peers FORCE ROW LEVEL SECURITY;
ALTER TABLE appraisal_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE appraisal_reviews FORCE ROW LEVEL SECURITY;

CREATE POLICY appraisal_cycles_tenant ON appraisal_cycles
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY appraisals_tenant ON appraisals
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY appraisal_peers_tenant ON appraisal_peers
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY appraisal_reviews_tenant ON appraisal_reviews
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON appraisal_cycles TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON appraisals TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON appraisal_peers TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON appraisal_reviews TO payroll_app;
