-- Plan 14: one row per join token issued (who, which role, until
-- when). Append only: no UPDATE or DELETE grant.

CREATE TABLE meeting_joins (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  meeting_id uuid NOT NULL REFERENCES meetings (id),
  user_id uuid NOT NULL REFERENCES users (id),
  role text NOT NULL CHECK (role IN ('host', 'cohost', 'participant')),
  issued_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX meeting_joins_meeting ON meeting_joins (company_id,
  meeting_id, issued_at);

ALTER TABLE meeting_joins ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_joins FORCE ROW LEVEL SECURITY;

CREATE POLICY meeting_joins_tenant ON meeting_joins
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON meeting_joins TO payroll_app;
