-- The helpdesk: tickets and their thread, queues, service level
-- policies, the working calendar and an audit trail. One engine serves
-- customer tickets and the staff variant (internal IT and HR requests).
-- Nothing is deleted: payroll_app has no DELETE grant. The thread and
-- the audit trail are insert and select only, so a message is never
-- rewritten and an audit line is never removed. The audit trail keeps
-- who, what, which ticket and when; it never holds a message's text.
-- Numbered above every earlier file because the runner refuses a new
-- file at or below the highest one already applied.

CREATE TABLE helpdesk_settings (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  -- Weekdays that are working days, 0 Sunday to 6 Saturday.
  work_days integer[] NOT NULL DEFAULT '{1,2,3,4,5}'
    CHECK (cardinality(work_days) BETWEEN 1 AND 7
      AND work_days <@ ARRAY[0, 1, 2, 3, 4, 5, 6]),
  start_min integer NOT NULL DEFAULT 480
    CHECK (start_min BETWEEN 0 AND 1439),
  end_min integer NOT NULL DEFAULT 1020
    CHECK (end_min BETWEEN 1 AND 1440),
  warn_pct integer NOT NULL DEFAULT 75
    CHECK (warn_pct BETWEEN 10 AND 95),
  -- The last ticket number issued (HD-0001 is 1).
  ticket_seq integer NOT NULL DEFAULT 0,
  updated_by uuid REFERENCES users (id),
  updated_at timestamptz NOT NULL,
  CHECK (start_min < end_min)
);

CREATE TABLE helpdesk_policies (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  name_en text NOT NULL CHECK (name_en <> ''),
  name_ar text NOT NULL DEFAULT '',
  calendar text NOT NULL CHECK (calendar IN ('business', 'always')),
  -- One first response and one resolution target per priority, in
  -- whole minutes (the API checks the numbers).
  targets jsonb NOT NULL
    CHECK (targets ?& ARRAY['low', 'normal', 'high', 'urgent']),
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (company_id, id)
);

CREATE TABLE helpdesk_queues (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  name_en text NOT NULL CHECK (name_en <> ''),
  name_ar text NOT NULL DEFAULT '',
  kind text NOT NULL CHECK (kind IN ('customer', 'staff')),
  members uuid[] NOT NULL CHECK (cardinality(members) >= 1),
  lead uuid NOT NULL,
  auto text NOT NULL CHECK (auto IN ('manual', 'round-robin',
    'least-loaded')),
  policy_id uuid NOT NULL,
  -- Words that route a new ticket here (lower case).
  keywords text[] NOT NULL DEFAULT '{}',
  last_member uuid,
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  CHECK (lead = ANY (members)),
  FOREIGN KEY (company_id, policy_id)
    REFERENCES helpdesk_policies (company_id, id)
);

CREATE TABLE helpdesk_tickets (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  ref text NOT NULL CHECK (ref ~ '^HD-\d{4,}$'),
  subject text NOT NULL CHECK (subject <> ''),
  body text NOT NULL CHECK (body <> ''),
  channel text NOT NULL CHECK (channel IN ('email', 'web', 'manual',
    'staff')),
  kind text NOT NULL CHECK (kind IN ('customer', 'staff')),
  queue_id uuid NOT NULL,
  priority text NOT NULL CHECK (priority IN ('low', 'normal', 'high',
    'urgent')),
  status text NOT NULL CHECK (status IN ('new', 'open', 'pending',
    'resolved', 'closed')),
  category text NOT NULL DEFAULT '',
  requester_name text NOT NULL DEFAULT '',
  requester_email text NOT NULL DEFAULT '',
  customer_ref text NOT NULL DEFAULT '',
  -- The staff member who asked (the staff variant).
  employee_id uuid REFERENCES users (id),
  assignee uuid REFERENCES users (id),
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  first_response_at timestamptz,
  resolved_at timestamptz,
  closed_at timestamptz,
  -- Pauses of the service level clock: [{from, to}], `to` null while
  -- the pause runs.
  pauses jsonb NOT NULL DEFAULT '[]',
  auto_level integer NOT NULL DEFAULT 0 CHECK (auto_level BETWEEN 0 AND 3),
  escalated_to uuid REFERENCES users (id),
  escalation_reason text NOT NULL DEFAULT '',
  survey jsonb,
  related_to uuid,
  routed_by text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  UNIQUE (company_id, ref),
  CHECK (status <> 'closed' OR closed_at IS NOT NULL),
  CHECK (status <> 'resolved' OR resolved_at IS NOT NULL),
  FOREIGN KEY (company_id, queue_id)
    REFERENCES helpdesk_queues (company_id, id)
);
CREATE INDEX helpdesk_tickets_status
  ON helpdesk_tickets (company_id, status, created_at);
CREATE INDEX helpdesk_tickets_employee
  ON helpdesk_tickets (company_id, employee_id);

CREATE TABLE helpdesk_messages (
  id uuid PRIMARY KEY,
  -- The order lines were written in, for two in the same millisecond.
  seq bigint GENERATED ALWAYS AS IDENTITY,
  company_id uuid NOT NULL REFERENCES companies (id),
  ticket_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('customer', 'reply', 'note',
    'system')),
  by_user uuid REFERENCES users (id),
  created_at timestamptz NOT NULL,
  body text NOT NULL DEFAULT '',
  -- For a system line: the words key and its one argument.
  msg_key text NOT NULL DEFAULT '',
  msg_arg text NOT NULL DEFAULT '',
  FOREIGN KEY (company_id, ticket_id)
    REFERENCES helpdesk_tickets (company_id, id)
);
CREATE INDEX helpdesk_messages_ticket
  ON helpdesk_messages (company_id, ticket_id, created_at);

CREATE TABLE helpdesk_audit (
  id uuid PRIMARY KEY,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  company_id uuid NOT NULL REFERENCES companies (id),
  ticket_id uuid,
  by_user uuid NOT NULL REFERENCES users (id),
  action text NOT NULL CHECK (action ~ '^[a-z][a-z-]{0,39}$'),
  created_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, ticket_id)
    REFERENCES helpdesk_tickets (company_id, id)
);
CREATE INDEX helpdesk_audit_ticket
  ON helpdesk_audit (company_id, ticket_id, created_at);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['helpdesk_settings', 'helpdesk_policies',
    'helpdesk_queues', 'helpdesk_tickets', 'helpdesk_messages',
    'helpdesk_audit'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (company_id = '
      'app_company_id()) WITH CHECK (company_id = app_company_id())',
      t || '_tenant', t);
  END LOOP;
END $$;

GRANT SELECT, INSERT, UPDATE ON helpdesk_settings, helpdesk_policies,
  helpdesk_queues, helpdesk_tickets TO payroll_app;
GRANT SELECT, INSERT ON helpdesk_messages, helpdesk_audit TO payroll_app;
