-- Plan 12: the VAT ledger of sale and purchase documents. Amounts are
-- integer fils in clear (Ruling 14) so periods sum in SQL; audit rows
-- never hold them. claimed_vat is the company's own figure (null = not
-- decided); the product decides no input tax.

CREATE TABLE vat_documents (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  direction text NOT NULL CHECK (direction IN ('sale', 'purchase')),
  kind text NOT NULL CHECK (kind IN ('tax-invoice', 'simplified-invoice',
    'credit-note')),
  document_number text NOT NULL,
  issue_date date NOT NULL,
  tax_date date NOT NULL,
  counterparty_name text NOT NULL,
  counterparty_trn text CHECK (counterparty_trn ~ '^[0-9]{15}$'),
  category_id uuid NOT NULL,
  treatment text NOT NULL CHECK (treatment IN ('standard', 'zero-rated',
    'exempt', 'out-of-scope', 'reverse-charge')),
  emirate text CHECK (emirate IN ('AZ', 'DU', 'SH', 'AJ', 'UQ', 'RK',
    'FU')),
  net bigint NOT NULL CHECK (net >= 0),
  vat bigint NOT NULL CHECK (vat >= 0),
  claimed_vat bigint CHECK (claimed_vat >= 0 AND claimed_vat <= vat),
  original_document_number text,
  credit_reason text,
  corrects_period_start date,
  original_currency text,
  exchange_rate text,
  description text,
  source text NOT NULL CHECK (source IN ('manual', 'expense-claim',
    'einvoice-sent', 'einvoice-received')),
  source_ref text,
  status text NOT NULL CHECK (status IN ('active', 'voided')),
  findings jsonb NOT NULL,
  void_note text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, category_id)
    REFERENCES tax_categories (company_id, id),
  CHECK (claimed_vat IS NULL OR direction = 'purchase'),
  CHECK (kind <> 'credit-note' OR (original_document_number IS NOT NULL
    AND credit_reason IS NOT NULL)),
  CHECK (status <> 'voided' OR void_note IS NOT NULL)
);

CREATE UNIQUE INDEX vat_documents_source
  ON vat_documents (company_id, source, source_ref)
  WHERE source_ref IS NOT NULL;
CREATE UNIQUE INDEX vat_documents_sale_number
  ON vat_documents (company_id, document_number)
  WHERE direction = 'sale' AND status = 'active';
-- A purchase is one supplier invoice: its TRN and number when the
-- supplier has a TRN (the name may be spelt differently), else the
-- lower-cased name and number.
CREATE UNIQUE INDEX vat_documents_purchase_trn_number
  ON vat_documents (company_id, counterparty_trn, document_number)
  WHERE direction = 'purchase' AND status = 'active'
    AND counterparty_trn IS NOT NULL;
CREATE UNIQUE INDEX vat_documents_purchase_name_number
  ON vat_documents (company_id, lower(counterparty_name), document_number)
  WHERE direction = 'purchase' AND status = 'active'
    AND counterparty_trn IS NULL;
CREATE INDEX vat_documents_tax_date ON vat_documents (company_id, tax_date);

ALTER TABLE vat_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE vat_documents FORCE ROW LEVEL SECURITY;
CREATE POLICY vat_documents_tenant ON vat_documents
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON vat_documents TO payroll_app;
