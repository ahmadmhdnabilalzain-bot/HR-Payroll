-- Plan 12: e-invoices exchanged through the accredited service
-- provider port. Received content is untrusted and kept as data; an
-- unreadable message keeps only error codes (raw_errors), never its
-- payload. One inbound row per provider message id; one provider send
-- per idempotency key (einvoice_sends).

CREATE TABLE einvoices (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  direction text NOT NULL CHECK (direction IN ('outbound', 'inbound')),
  type text NOT NULL CHECK (type IN ('invoice', 'credit-note')),
  number text NOT NULL,
  issue_date date NOT NULL,
  transaction_date date NOT NULL,
  supplier jsonb NOT NULL,
  buyer jsonb NOT NULL,
  lines jsonb NOT NULL,
  net bigint NOT NULL CHECK (net >= 0),
  vat bigint NOT NULL CHECK (vat >= 0),
  gross bigint NOT NULL CHECK (gross >= 0),
  preceding_number text,
  credit_reason text,
  category_id uuid,
  emirate text,
  status text NOT NULL CHECK (status IN ('draft', 'accepted', 'rejected',
    'failed', 'received', 'unreadable')),
  revision integer NOT NULL CHECK (revision >= 1),
  issue_by date,
  provider_message_id text,
  tax_data_reported boolean,
  accepted_at timestamptz,
  provider_errors jsonb NOT NULL,
  vat_document_id uuid,
  match_status text CHECK (match_status IN ('unmatched', 'suggested',
    'matched', 'created')),
  raw_errors jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, category_id)
    REFERENCES tax_categories (company_id, id),
  FOREIGN KEY (company_id, vat_document_id)
    REFERENCES vat_documents (company_id, id),
  CHECK ((direction = 'outbound') = (status IN ('draft', 'accepted',
    'rejected', 'failed'))),
  CHECK (direction = 'outbound' OR provider_message_id IS NOT NULL),
  CHECK (direction = 'outbound' OR status = 'unreadable' OR
    match_status IS NOT NULL),
  CHECK (direction = 'inbound' OR category_id IS NOT NULL)
);

CREATE UNIQUE INDEX einvoices_outbound_number ON einvoices
  (company_id, number) WHERE direction = 'outbound';
CREATE UNIQUE INDEX einvoices_inbound_message ON einvoices
  (company_id, provider_message_id) WHERE direction = 'inbound';

CREATE TABLE einvoice_sends (
  company_id uuid NOT NULL REFERENCES companies (id),
  idempotency_key text NOT NULL,
  einvoice_id uuid NOT NULL,
  request_key text NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, idempotency_key),
  FOREIGN KEY (company_id, einvoice_id) REFERENCES einvoices (company_id, id)
);

CREATE TABLE einvoice_cursor (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  cursor text,
  -- Set while the last sync could not move the cursor (re-review N5).
  stalled_at timestamptz,
  updated_at timestamptz NOT NULL
);

ALTER TABLE einvoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE einvoices FORCE ROW LEVEL SECURITY;
ALTER TABLE einvoice_sends ENABLE ROW LEVEL SECURITY;
ALTER TABLE einvoice_sends FORCE ROW LEVEL SECURITY;
ALTER TABLE einvoice_cursor ENABLE ROW LEVEL SECURITY;
ALTER TABLE einvoice_cursor FORCE ROW LEVEL SECURITY;

CREATE POLICY einvoices_tenant ON einvoices
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY einvoice_sends_tenant ON einvoice_sends
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY einvoice_cursor_tenant ON einvoice_cursor
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON einvoices, einvoice_sends, einvoice_cursor
  TO payroll_app;
