-- The messaging channel and removal on request (LEDGER 24cw, 24dc,
-- 24dn). No column holds a phone number, a name, an e-mail, a national
-- id or free text: a phone is a one-way hash (and only the fact that
-- the demo can reach it), a reason is one of four words, a report is
-- codes and counts. Every table is append only (insert and select):
-- nothing is updated or deleted (24ak). Row-level security keeps each
-- company to itself.

-- One row per signed version; the newest version is the setting.
CREATE TABLE messaging_settings (
  company_id uuid NOT NULL REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  channel text NOT NULL CHECK (channel IN ('demo', 'messaging-app')),
  notices jsonb NOT NULL,
  unreachable jsonb NOT NULL,
  set_by uuid NOT NULL REFERENCES users (id),
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, version)
);

-- A person's own choice: the newest row of a person is their state.
CREATE TABLE messaging_opt_events (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  employee_id uuid NOT NULL REFERENCES employees (id),
  opted_in boolean NOT NULL,
  phone_hash text CHECK (phone_hash ~ '^[0-9a-f]{64}$'),
  reachable boolean NOT NULL,
  by_user uuid NOT NULL REFERENCES users (id),
  at timestamptz NOT NULL,
  CHECK (NOT opted_in OR phone_hash IS NOT NULL)
);

CREATE INDEX messaging_opt_events_person
  ON messaging_opt_events (company_id, employee_id, at);

-- The send log: what was recorded, never the text or the number.
CREATE TABLE messaging_send_log (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  seq integer NOT NULL CHECK (seq >= 1),
  idem_key uuid NOT NULL,
  reference text NOT NULL CHECK (reference ~ '^MSG-[0-9]{4,}$'),
  employee_id uuid NOT NULL REFERENCES employees (id),
  kind text NOT NULL CHECK (kind IN ('payslip-ready', 'pay-paid',
    'leave-booked', 'leave-declined', 'test-notice')),
  channel text NOT NULL CHECK (channel IN ('demo', 'messaging-app')),
  simulated boolean NOT NULL,
  state text NOT NULL CHECK (state IN ('queued', 'delivered', 'failed')),
  reason text NOT NULL CHECK (reason IN ('', 'demo-unreachable',
    'not-connected')),
  sent_by uuid NOT NULL REFERENCES users (id),
  at timestamptz NOT NULL,
  UNIQUE (company_id, seq),
  UNIQUE (company_id, idem_key)
);

CREATE TABLE privacy_removal_requests (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  employee_id uuid NOT NULL REFERENCES employees (id),
  reason text NOT NULL CHECK (reason IN ('left-company',
    'consent-withdrawn', 'no-longer-needed', 'other')),
  raised_by uuid NOT NULL REFERENCES users (id),
  raised_at timestamptz NOT NULL
);

CREATE INDEX privacy_removal_requests_person
  ON privacy_removal_requests (company_id, employee_id);

-- At most one decision per request; the report is codes and counts.
CREATE TABLE privacy_removal_decisions (
  request_id uuid PRIMARY KEY REFERENCES privacy_removal_requests (id),
  company_id uuid NOT NULL REFERENCES companies (id),
  verdict text NOT NULL CHECK (verdict IN ('sign', 'decline')),
  report jsonb,
  decided_by uuid NOT NULL REFERENCES users (id),
  decided_at timestamptz NOT NULL
);

ALTER TABLE messaging_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE messaging_settings FORCE ROW LEVEL SECURITY;
ALTER TABLE messaging_opt_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE messaging_opt_events FORCE ROW LEVEL SECURITY;
ALTER TABLE messaging_send_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE messaging_send_log FORCE ROW LEVEL SECURITY;
ALTER TABLE privacy_removal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE privacy_removal_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE privacy_removal_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE privacy_removal_decisions FORCE ROW LEVEL SECURITY;

CREATE POLICY messaging_settings_tenant ON messaging_settings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY messaging_opt_events_tenant ON messaging_opt_events
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY messaging_send_log_tenant ON messaging_send_log
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY privacy_removal_requests_tenant
  ON privacy_removal_requests
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY privacy_removal_decisions_tenant
  ON privacy_removal_decisions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON messaging_settings TO payroll_app;
GRANT SELECT, INSERT ON messaging_opt_events TO payroll_app;
GRANT SELECT, INSERT ON messaging_send_log TO payroll_app;
GRANT SELECT, INSERT ON privacy_removal_requests TO payroll_app;
GRANT SELECT, INSERT ON privacy_removal_decisions TO payroll_app;
