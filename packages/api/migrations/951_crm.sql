-- CRM and sales (LEDGER 24dk, task 16). Leads, companies, contacts,
-- opportunities, activities, quotations, renewals, attachments (metadata
-- only), the timeline, the settings and the seats. Money is whole fils
-- in bigint: one unit across the demo store, the engine and the API.
-- Days are text YYYY-MM-DD (checked), so no time zone can move them.
-- Nothing is deleted: payroll_app has no DELETE grant; the timeline and
-- the attachment list are insert and select only.

CREATE TABLE crm_settings (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  template_id text NOT NULL,
  edits jsonb,
  -- The last quotation number issued (Q-0001 is 1).
  quote_seq integer NOT NULL DEFAULT 0,
  updated_by uuid REFERENCES users (id),
  updated_at timestamptz NOT NULL
);

CREATE TABLE crm_seats (
  company_id uuid NOT NULL REFERENCES companies (id),
  user_id uuid NOT NULL REFERENCES users (id),
  role text NOT NULL
    -- 'none' takes a seat away (no DELETE grant exists).
    CHECK (role IN ('sales_manager', 'sales_rep', 'finance_read',
      'none')),
  set_by uuid NOT NULL REFERENCES users (id),
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, user_id)
);

CREATE TABLE crm_companies (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  name text NOT NULL,
  name_ar text NOT NULL DEFAULT '',
  trn text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  owner uuid NOT NULL REFERENCES users (id),
  on_day text NOT NULL CHECK (on_day ~ '^\d{4}-\d{2}-\d{2}$'),
  customer_id text,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id)
);

CREATE TABLE crm_contacts (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  name text NOT NULL,
  title text NOT NULL DEFAULT '',
  crm_company_id uuid,
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  owner uuid NOT NULL REFERENCES users (id),
  on_day text NOT NULL CHECK (on_day ~ '^\d{4}-\d{2}-\d{2}$'),
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, crm_company_id)
    REFERENCES crm_companies (company_id, id)
);

CREATE TABLE crm_leads (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  name text NOT NULL,
  contact_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  source text NOT NULL,
  offer_type text NOT NULL,
  state text NOT NULL CHECK (state IN ('new', 'working', 'qualified',
    'disqualified', 'converted')),
  owner uuid NOT NULL REFERENCES users (id),
  on_day text NOT NULL CHECK (on_day ~ '^\d{4}-\d{2}-\d{2}$'),
  field_values jsonb NOT NULL DEFAULT '{}',
  note text NOT NULL DEFAULT '',
  reason text NOT NULL DEFAULT '',
  crm_company_id uuid,
  contact_id uuid,
  opp_id uuid,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id)
);

CREATE TABLE crm_opportunities (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  name text NOT NULL,
  crm_company_id uuid,
  contact_id uuid,
  lead_id uuid,
  offer_type text NOT NULL,
  stage text NOT NULL,
  value bigint NOT NULL CHECK (value BETWEEN 0 AND 1000000000000),
  close_by text NOT NULL CHECK (close_by ~ '^\d{4}-\d{2}-\d{2}$'),
  owner uuid NOT NULL REFERENCES users (id),
  on_day text NOT NULL CHECK (on_day ~ '^\d{4}-\d{2}-\d{2}$'),
  field_values jsonb NOT NULL DEFAULT '{}',
  note text NOT NULL DEFAULT '',
  lost_reason text NOT NULL DEFAULT '',
  closed_on text CHECK (closed_on ~ '^\d{4}-\d{2}-\d{2}$'),
  term_months integer CHECK (term_months BETWEEN 1 AND 120),
  renews_opp_id uuid,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, crm_company_id)
    REFERENCES crm_companies (company_id, id)
);
CREATE INDEX crm_opportunities_stage
  ON crm_opportunities (company_id, stage);

CREATE TABLE crm_activities (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  type text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('call', 'meeting', 'task', 'note')),
  subject text NOT NULL,
  note text NOT NULL DEFAULT '',
  record_kind text NOT NULL CHECK (record_kind IN ('lead', 'contact',
    'company', 'opportunity', 'quote', 'renewal')),
  record_id uuid NOT NULL,
  owner uuid NOT NULL REFERENCES users (id),
  due text CHECK (due ~ '^\d{4}-\d{2}-\d{2}$'),
  done_on text CHECK (done_on ~ '^\d{4}-\d{2}-\d{2}$'),
  done_by uuid REFERENCES users (id),
  by_user uuid NOT NULL REFERENCES users (id),
  on_day text NOT NULL CHECK (on_day ~ '^\d{4}-\d{2}-\d{2}$'),
  origin text NOT NULL CHECK (origin IN ('hand', 'nudge', 'renewal')),
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id)
);
CREATE INDEX crm_activities_record
  ON crm_activities (company_id, record_kind, record_id);

CREATE TABLE crm_quotes (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  ref text NOT NULL,
  opp_id uuid NOT NULL,
  crm_company_id uuid,
  contact_id uuid,
  -- The version in force and the earlier ones, as the lines were.
  current_version jsonb NOT NULL,
  -- The VAT rate the totals were worked at, so a later template edit
  -- never moves a quotation already made.
  vat_percent integer NOT NULL CHECK (vat_percent BETWEEN 0 AND 100),
  history jsonb NOT NULL DEFAULT '[]',
  state text NOT NULL CHECK (state IN ('draft', 'waiting', 'signed-off',
    'declined', 'sent', 'accepted', 'rejected', 'expired', 'converted')),
  by_user uuid NOT NULL REFERENCES users (id),
  on_day text NOT NULL CHECK (on_day ~ '^\d{4}-\d{2}-\d{2}$'),
  submitted_by uuid REFERENCES users (id),
  needs text CHECK (needs IN ('sales_manager', 'gm')),
  decided_by uuid REFERENCES users (id),
  decided_on text CHECK (decided_on ~ '^\d{4}-\d{2}-\d{2}$'),
  decide_reason text NOT NULL DEFAULT '',
  sent_on text CHECK (sent_on ~ '^\d{4}-\d{2}-\d{2}$'),
  answered_on text CHECK (answered_on ~ '^\d{4}-\d{2}-\d{2}$'),
  nudges jsonb NOT NULL DEFAULT '[]',
  customer_id text,
  invoice_draft_id text,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  UNIQUE (company_id, ref),
  FOREIGN KEY (company_id, opp_id)
    REFERENCES crm_opportunities (company_id, id)
);

CREATE TABLE crm_renewals (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  opp_id uuid NOT NULL,
  due_on text NOT NULL CHECK (due_on ~ '^\d{4}-\d{2}-\d{2}$'),
  remind_on text NOT NULL CHECK (remind_on ~ '^\d{4}-\d{2}-\d{2}$'),
  state text NOT NULL CHECK (state IN ('open', 'renewed', 'lost')),
  owner uuid NOT NULL REFERENCES users (id),
  on_day text NOT NULL CHECK (on_day ~ '^\d{4}-\d{2}-\d{2}$'),
  renewal_opp_id uuid,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  -- A won opportunity makes one renewal, however often it is replayed.
  UNIQUE (company_id, opp_id),
  FOREIGN KEY (company_id, opp_id)
    REFERENCES crm_opportunities (company_id, id)
);

-- Metadata only: the file itself, if any, lives in the files module.
CREATE TABLE crm_attachments (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  kind text NOT NULL,
  name text NOT NULL,
  record_kind text NOT NULL CHECK (record_kind IN ('lead', 'contact',
    'company', 'opportunity', 'quote', 'renewal')),
  record_id uuid NOT NULL,
  file_id uuid,
  by_user uuid NOT NULL REFERENCES users (id),
  on_day text NOT NULL CHECK (on_day ~ '^\d{4}-\d{2}-\d{2}$'),
  created_at timestamptz NOT NULL
);
CREATE INDEX crm_attachments_record
  ON crm_attachments (company_id, record_kind, record_id);

CREATE TABLE crm_events (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  record_kind text NOT NULL CHECK (record_kind IN ('lead', 'contact',
    'company', 'opportunity', 'quote', 'renewal')),
  record_id uuid NOT NULL,
  on_day text NOT NULL CHECK (on_day ~ '^\d{4}-\d{2}-\d{2}$'),
  by_user uuid NOT NULL REFERENCES users (id),
  kind text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL
);
CREATE INDEX crm_events_record
  ON crm_events (company_id, record_kind, record_id, created_at);

-- The in-module fallback of the sales port: a sales invoice DRAFT kept
-- here while the sales module is absent. It never posts anything.
CREATE TABLE crm_invoice_drafts (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  quote_id uuid NOT NULL,
  customer_id text NOT NULL,
  customer_name text NOT NULL,
  lines jsonb NOT NULL,
  net bigint NOT NULL,
  vat bigint NOT NULL,
  total bigint NOT NULL,
  by_user uuid NOT NULL REFERENCES users (id),
  on_day text NOT NULL CHECK (on_day ~ '^\d{4}-\d{2}-\d{2}$'),
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, quote_id),
  FOREIGN KEY (company_id, quote_id)
    REFERENCES crm_quotes (company_id, id)
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['crm_settings', 'crm_seats', 'crm_companies',
    'crm_contacts', 'crm_leads', 'crm_opportunities', 'crm_activities',
    'crm_quotes', 'crm_renewals', 'crm_attachments', 'crm_events',
    'crm_invoice_drafts'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (company_id = '
      'app_company_id()) WITH CHECK (company_id = app_company_id())',
      t || '_tenant', t);
  END LOOP;
END $$;

GRANT SELECT, INSERT, UPDATE ON crm_settings, crm_seats, crm_companies,
  crm_contacts, crm_leads, crm_opportunities, crm_activities, crm_quotes,
  crm_renewals TO payroll_app;
GRANT SELECT, INSERT ON crm_attachments, crm_events, crm_invoice_drafts
  TO payroll_app;
