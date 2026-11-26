-- Plan 11 Task 9: who confirmed a manual readiness item, with which
-- evidence. A new confirmation replaces the old one (audited).

CREATE TABLE readiness_confirmations (
  company_id uuid NOT NULL REFERENCES companies (id),
  item_id text NOT NULL CHECK (item_id IN ('trade-licence-on-file',
    'establishment-card-on-file')),
  evidence_ids uuid[] NOT NULL,
  confirmed_by uuid NOT NULL,
  confirmed_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, item_id)
);

ALTER TABLE readiness_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE readiness_confirmations FORCE ROW LEVEL SECURITY;
CREATE POLICY readiness_confirmations_tenant ON readiness_confirmations
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON readiness_confirmations TO payroll_app;
