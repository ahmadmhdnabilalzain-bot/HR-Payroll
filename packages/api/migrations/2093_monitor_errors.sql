-- Error monitoring (LEDGER 24al, 24cy): scrubbed error reports, the
-- alert rule sets the IT seat signs, and the alerts they fired. No
-- column holds a name, contact data, an id of a person or an amount:
-- the user is a 16 hex hash and the route is a pattern; the API refuses
-- a report that still carries a value (MONITOR_REPORT_HAS_DATA).
-- Every table is append only (insert and select): nothing is updated
-- or deleted (24ak). Row-level security keeps each company to itself.

CREATE TABLE monitor_error_reports (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  fingerprint text NOT NULL CHECK (fingerprint ~ '^[0-9a-f]{16}$'),
  message text NOT NULL CHECK (length(message) BETWEEN 1 AND 500),
  route text NOT NULL CHECK (route ~ '^/' AND length(route) <= 300),
  release text NOT NULL CHECK (length(release) <= 40),
  tenant_tag text NOT NULL CHECK (tenant_tag ~ '^[a-z][a-z0-9-]{0,39}$'),
  user_hash text NOT NULL CHECK (user_hash ~ '^[0-9a-f]{16}$'),
  seat text NOT NULL CHECK (seat ~ '^[a-z][a-z0-9_-]{0,31}$'),
  at timestamptz NOT NULL,
  count integer NOT NULL CHECK (count BETWEEN 1 AND 10000),
  received_at timestamptz NOT NULL
);

CREATE INDEX monitor_error_reports_group
  ON monitor_error_reports (company_id, fingerprint, at);

-- One row per signed version; the newest version is the rule set.
CREATE TABLE monitor_alert_rule_sets (
  company_id uuid NOT NULL REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  rules jsonb NOT NULL,
  signed_by uuid NOT NULL REFERENCES users (id),
  signed_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, version)
);

CREATE TABLE monitor_alerts (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  report_id uuid NOT NULL REFERENCES monitor_error_reports (id),
  rule_id text NOT NULL,
  rule_version integer NOT NULL,
  fingerprint text NOT NULL CHECK (fingerprint ~ '^[0-9a-f]{16}$'),
  reason text NOT NULL CHECK (reason IN ('threshold', 'new')),
  notify_kind text NOT NULL CHECK (notify_kind IN ('seat', 'role')),
  notify_id text NOT NULL,
  total integer NOT NULL,
  at timestamptz NOT NULL
);

ALTER TABLE monitor_error_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitor_error_reports FORCE ROW LEVEL SECURITY;
ALTER TABLE monitor_alert_rule_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitor_alert_rule_sets FORCE ROW LEVEL SECURITY;
ALTER TABLE monitor_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitor_alerts FORCE ROW LEVEL SECURITY;

CREATE POLICY monitor_error_reports_tenant ON monitor_error_reports
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY monitor_alert_rule_sets_tenant ON monitor_alert_rule_sets
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY monitor_alerts_tenant ON monitor_alerts
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON monitor_error_reports TO payroll_app;
GRANT SELECT, INSERT ON monitor_alert_rule_sets TO payroll_app;
GRANT SELECT, INSERT ON monitor_alerts TO payroll_app;
