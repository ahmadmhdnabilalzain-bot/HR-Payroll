-- B1 security controls: the sign-in network list, the mobile-code sign-in
-- switch, support seats and their access log. Every switch is off until a
-- company turns it on. Rows are per company; the access log is append only.

CREATE TABLE security_ip_allow_list (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  enabled boolean NOT NULL DEFAULT false,
  entries jsonb NOT NULL DEFAULT '[]'::jsonb,
  version integer NOT NULL DEFAULT 0 CHECK (version >= 0),
  updated_by text,
  updated_at timestamptz
);

CREATE TABLE security_sign_in_code_settings (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  enabled boolean NOT NULL DEFAULT false
);

-- One row per code challenge. The body is the stored challenge: a digest
-- of the code, never the code itself.
CREATE TABLE security_sign_in_challenges (
  id text PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  user_id uuid NOT NULL,
  body jsonb NOT NULL,
  issued_at bigint NOT NULL
);
CREATE INDEX security_sign_in_challenges_user
  ON security_sign_in_challenges (company_id, user_id, issued_at);

CREATE TABLE security_support_seats (
  company_id uuid NOT NULL REFERENCES companies (id),
  id text NOT NULL CHECK (char_length(id) BETWEEN 1 AND 64),
  scopes text[] NOT NULL,
  from_ms bigint NOT NULL,
  to_ms bigint NOT NULL CHECK (to_ms > from_ms),
  granted_by text NOT NULL,
  reason text NOT NULL,
  revoked_at bigint,
  PRIMARY KEY (company_id, id)
);

CREATE TABLE security_support_access_log (
  seq bigserial PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  at bigint NOT NULL,
  seat_id text NOT NULL,
  scope text NOT NULL,
  route text NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('opened', 'refused')),
  reason text NOT NULL
);
CREATE INDEX security_support_access_log_company
  ON security_support_access_log (company_id, seq);

ALTER TABLE security_ip_allow_list ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_ip_allow_list FORCE ROW LEVEL SECURITY;
ALTER TABLE security_sign_in_code_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_sign_in_code_settings FORCE ROW LEVEL SECURITY;
ALTER TABLE security_sign_in_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_sign_in_challenges FORCE ROW LEVEL SECURITY;
ALTER TABLE security_support_seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_support_seats FORCE ROW LEVEL SECURITY;
ALTER TABLE security_support_access_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_support_access_log FORCE ROW LEVEL SECURITY;

CREATE POLICY security_ip_allow_list_tenant ON security_ip_allow_list
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY security_sign_in_code_settings_tenant
  ON security_sign_in_code_settings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY security_sign_in_challenges_tenant
  ON security_sign_in_challenges
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY security_support_seats_tenant ON security_support_seats
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY security_support_access_log_tenant
  ON security_support_access_log
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON security_ip_allow_list TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON security_sign_in_code_settings
  TO payroll_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON security_sign_in_challenges
  TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON security_support_seats TO payroll_app;
-- The access log is append only: no UPDATE or DELETE grant.
GRANT SELECT, INSERT ON security_support_access_log TO payroll_app;
GRANT USAGE, SELECT ON SEQUENCE security_support_access_log_seq_seq
  TO payroll_app;
