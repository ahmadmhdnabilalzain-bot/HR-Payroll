-- Finance slice B: payables (suppliers, bills, payment proposals).
--
-- Numbering: Appendix D1 gave slice B 1808, which slice A1b used for the
-- initial-state guards, so the payables tables and the document reads
-- sit here; 1813 stays free for the exchange rates. Plan 12 and Plan 16
-- tables are not on this branch, so the tables of Plan 16 (1601, 1603,
-- 1604) are created here under their
-- own names; purchase orders and goods receipts (1602) are not built.
-- Nothing in this file moves money: a payment batch is a proposal.

-- The posting rules engine learns two events (spec 3.6): a bill and a
-- credit note. The pay events keep their rows and their hashes.
ALTER TABLE posting_rule_versions
  DROP CONSTRAINT IF EXISTS posting_rule_versions_event_check;
ALTER TABLE posting_rule_versions
  ADD CONSTRAINT posting_rule_versions_event_check CHECK (event IN
    ('pay-run', 'pay-run-correction', 'final-settlement', 'bill',
     'bill-credit-note'));
ALTER TABLE posting_events
  DROP CONSTRAINT IF EXISTS posting_events_event_check;
ALTER TABLE posting_events
  ADD CONSTRAINT posting_events_event_check CHECK (event IN
    ('pay-run', 'pay-run-correction', 'final-settlement', 'bill',
     'bill-credit-note'));

-- Suppliers. The bank detail is sealed with the company key (AAD
-- "<companyId>:suppliers:bank_enc:<id>"); it changes only through an
-- approved change request, never by an edit.
CREATE TABLE suppliers (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  name_ar text CHECK (name_ar IS NULL
    OR char_length(name_ar) BETWEEN 1 AND 200),
  kind text NOT NULL DEFAULT 'company' CHECK (kind IN ('company',
    'sole-trader', 'overseas')),
  trn text CHECK (trn IS NULL OR trn ~ '^[0-9]{15}$'),
  country text NOT NULL DEFAULT 'AE' CHECK (country ~ '^[A-Z]{2}$'),
  licence_no text CHECK (licence_no IS NULL
    OR char_length(licence_no) BETWEEN 1 AND 60),
  licence_authority text CHECK (licence_authority IS NULL
    OR char_length(licence_authority) BETWEEN 1 AND 100),
  address text CHECK (address IS NULL OR char_length(address) <= 400),
  bank_kind text NOT NULL DEFAULT 'none' CHECK (bank_kind IN ('none',
    'ae-iban', 'foreign')),
  bank_enc text,
  bank_version integer NOT NULL DEFAULT 0 CHECK (bank_version >= 0),
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  CHECK ((bank_kind = 'none') = (bank_enc IS NULL)),
  CHECK (bank_kind <> 'ae-iban' OR country = 'AE')
);
CREATE UNIQUE INDEX suppliers_trn ON suppliers (company_id, entity_id, trn)
  WHERE trn IS NOT NULL;

CREATE FUNCTION suppliers_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.bank_kind <> 'none' OR NEW.bank_version <> 0 THEN
      RAISE EXCEPTION 'a supplier starts with no bank detail; add it by '
        'an approved change request';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.entity_id <> OLD.entity_id OR NEW.created_by <> OLD.created_by
    OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'a supplier keeps its identity';
  END IF;
  IF NEW.bank_enc IS DISTINCT FROM OLD.bank_enc
    OR NEW.bank_kind <> OLD.bank_kind THEN
    IF NEW.bank_version <> OLD.bank_version + 1 THEN
      RAISE EXCEPTION 'a bank detail change moves the version by one';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM supplier_change_requests r
      WHERE r.company_id = NEW.company_id AND r.supplier_id = NEW.id
        AND r.status = 'approved' AND r.applied_at IS NULL
        AND r.new_bank_kind = NEW.bank_kind
        AND r.new_bank_enc IS NOT DISTINCT FROM NEW.bank_enc) THEN
      RAISE EXCEPTION 'a bank detail changes only by an approved change '
        'request';
    END IF;
  ELSIF NEW.bank_version <> OLD.bank_version THEN
    RAISE EXCEPTION 'the bank version moves with the detail';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER suppliers_guard BEFORE INSERT OR UPDATE ON suppliers
  FOR EACH ROW EXECUTE FUNCTION suppliers_guard();
CREATE TRIGGER suppliers_no_delete BEFORE DELETE ON suppliers
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- A change of a supplier's bank detail: two people on the spine
-- (subject `supplier-change`, step-up to decide). The new detail is
-- sealed; the master is updated from the approval and says so here.
CREATE TABLE supplier_change_requests (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  supplier_id uuid NOT NULL,
  new_bank_kind text NOT NULL CHECK (new_bank_kind IN ('none', 'ae-iban',
    'foreign')),
  new_bank_enc text,
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 3 AND 300),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested',
    'approved', 'declined')),
  requested_by uuid NOT NULL,
  requested_at timestamptz NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  applied_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, supplier_id)
    REFERENCES suppliers (company_id, id),
  CHECK ((new_bank_kind = 'none') = (new_bank_enc IS NULL)),
  CHECK (decided_by IS NULL OR decided_by <> requested_by),
  CHECK ((status = 'requested') = (decided_by IS NULL)),
  CHECK (applied_at IS NULL OR status = 'approved')
);
CREATE UNIQUE INDEX supplier_change_one_open
  ON supplier_change_requests (company_id, supplier_id)
  WHERE status = 'requested';

CREATE FUNCTION supplier_changes_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'requested' OR NEW.decided_by IS NOT NULL
      OR NEW.applied_at IS NOT NULL THEN
      RAISE EXCEPTION 'a change request starts as requested';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.supplier_id <> OLD.supplier_id
    OR NEW.new_bank_kind <> OLD.new_bank_kind
    OR NEW.new_bank_enc IS DISTINCT FROM OLD.new_bank_enc
    OR NEW.requested_by <> OLD.requested_by THEN
    RAISE EXCEPTION 'a change request keeps its content';
  END IF;
  IF OLD.status = 'requested' AND NEW.status IN ('approved', 'declined')
    AND NEW.applied_at IS NULL THEN
    RETURN NEW;
  END IF;
  IF OLD.status = 'approved' AND NEW.status = 'approved'
    AND OLD.applied_at IS NULL AND NEW.applied_at IS NOT NULL
    AND NEW.decided_by = OLD.decided_by THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'a change request cannot move from % to %', OLD.status,
    NEW.status;
END
$$;
CREATE TRIGGER supplier_changes_guard
  BEFORE INSERT OR UPDATE ON supplier_change_requests
  FOR EACH ROW EXECUTE FUNCTION supplier_changes_guard();
CREATE TRIGGER supplier_changes_no_delete
  BEFORE DELETE ON supplier_change_requests
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- A person's check of a supplier (Decision 13 evidence): who checked,
-- how, and the outcome. There is no machine check of a TRN here.
CREATE TABLE supplier_verifications (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  supplier_id uuid NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('verified', 'not-verified')),
  method text NOT NULL CHECK (method IN ('portal-screenshot',
    'printout', 'bank-letter', 'other')),
  note text CHECK (note IS NULL OR char_length(note) <= 300),
  checked_by uuid NOT NULL,
  checked_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, supplier_id)
    REFERENCES suppliers (company_id, id)
);
CREATE TRIGGER supplier_verifications_append_only
  BEFORE UPDATE OR DELETE ON supplier_verifications
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- Document reads (spec 3.15): what a reader proposed from a document,
-- kept beside the bill drafted from it; for a received XML the file
-- itself, sealed and write-once, with its SHA-256. Audit entries name
-- the hash, never the text.
CREATE TABLE document_reads (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  source text NOT NULL CHECK (source IN ('xml', 'text-layer', 'ocr',
    'manual')),
  reader_id text NOT NULL CHECK (char_length(reader_id) BETWEEN 1 AND 60),
  reader_kind text NOT NULL CHECK (reader_kind IN ('demo', 'service',
    'xml')),
  file_id uuid,
  sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  fields jsonb NOT NULL CHECK (jsonb_typeof(fields) = 'object'),
  xml_enc text CHECK ((source = 'xml') = (xml_enc IS NOT NULL)),
  dictionary_version text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  FOREIGN KEY (company_id, file_id) REFERENCES files (company_id, id)
);
CREATE INDEX document_reads_by_hash
  ON document_reads (company_id, entity_id, sha256);
CREATE TRIGGER document_reads_append_only
  BEFORE UPDATE OR DELETE ON document_reads
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- Bills and credit notes. Amounts are as printed, in fils of the
-- document currency; only an AED bill can be submitted in this slice.
-- After submit the content is frozen: the sign-off binds to its hash.
CREATE TABLE bills (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  supplier_id uuid NOT NULL,
  kind text NOT NULL DEFAULT 'bill' CHECK (kind IN ('bill',
    'credit-note')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft',
    'submitted', 'signed-off', 'declined', 'booked')),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual',
    'reading', 'xml')),
  number text CHECK (number IS NULL OR char_length(number) BETWEEN 1 AND 80),
  issue_date date,
  supply_date date,
  due_date date,
  currency text NOT NULL DEFAULT 'AED' CHECK (currency ~ '^[A-Z]{3}$'),
  exchange_rate text CHECK (exchange_rate IS NULL
    OR exchange_rate ~ '^[0-9]{1,6}(\.[0-9]{1,8})?$'),
  net_total bigint NOT NULL CHECK (net_total >= 0),
  vat_total bigint NOT NULL CHECK (vat_total >= 0),
  gross_total bigint NOT NULL CHECK (gross_total >= 0),
  facts jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(facts) = 'object'),
  -- The lines (wire form, amounts as fils strings) live on the bill and
  -- freeze with it. Each line names its account, tax code and treatment;
  -- the tax code is checked against `tax_codes` when the bill is saved.
  lines jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(lines) = 'array'
    AND jsonb_array_length(lines) <= 200),
  po_reference text CHECK (po_reference IS NULL
    OR char_length(po_reference) <= 80),
  file_id uuid,
  file_sha256 text CHECK (file_sha256 IS NULL
    OR file_sha256 ~ '^[0-9a-f]{64}$'),
  read_id uuid,
  preceding_bill_id uuid,
  content_hash text CHECK (content_hash IS NULL
    OR content_hash ~ '^[0-9a-f]{64}$'),
  dup_override_reason text CHECK (dup_override_reason IS NULL
    OR char_length(dup_override_reason) BETWEEN 3 AND 300),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  submitted_by uuid,
  submitted_at timestamptz,
  decided_by uuid,
  decided_at timestamptz,
  booked_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  FOREIGN KEY (company_id, supplier_id)
    REFERENCES suppliers (company_id, id),
  FOREIGN KEY (company_id, file_id) REFERENCES files (company_id, id),
  FOREIGN KEY (company_id, read_id)
    REFERENCES document_reads (company_id, id),
  FOREIGN KEY (company_id, preceding_bill_id)
    REFERENCES bills (company_id, id),
  CHECK (decided_by IS NULL OR decided_by <> submitted_by),
  CHECK ((status = 'draft') = (content_hash IS NULL)),
  CHECK ((status = 'draft') = (submitted_by IS NULL)),
  CHECK (preceding_bill_id IS NULL OR kind = 'credit-note')
);
CREATE INDEX bills_by_supplier ON bills (company_id, entity_id,
  supplier_id, issue_date);
CREATE INDEX bills_by_file ON bills (company_id, entity_id, file_sha256)
  WHERE file_sha256 IS NOT NULL;

CREATE FUNCTION bills_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'draft' OR NEW.decided_by IS NOT NULL
      OR NEW.booked_at IS NOT NULL THEN
      RAISE EXCEPTION 'a bill starts as an undecided draft';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.entity_id <> OLD.entity_id OR NEW.created_by <> OLD.created_by
    OR NEW.kind <> OLD.kind OR NEW.source <> OLD.source
    OR NEW.read_id IS DISTINCT FROM OLD.read_id THEN
    RAISE EXCEPTION 'a bill keeps its identity';
  END IF;
  IF OLD.status <> 'draft' AND (
      NEW.supplier_id <> OLD.supplier_id
      OR NEW.number IS DISTINCT FROM OLD.number
      OR NEW.issue_date IS DISTINCT FROM OLD.issue_date
      OR NEW.supply_date IS DISTINCT FROM OLD.supply_date
      OR NEW.due_date IS DISTINCT FROM OLD.due_date
      OR NEW.currency <> OLD.currency
      OR NEW.exchange_rate IS DISTINCT FROM OLD.exchange_rate
      OR NEW.net_total <> OLD.net_total OR NEW.vat_total <> OLD.vat_total
      OR NEW.gross_total <> OLD.gross_total OR NEW.facts <> OLD.facts
      OR NEW.lines <> OLD.lines
      OR NEW.po_reference IS DISTINCT FROM OLD.po_reference
      OR NEW.file_id IS DISTINCT FROM OLD.file_id
      OR NEW.file_sha256 IS DISTINCT FROM OLD.file_sha256
      OR NEW.preceding_bill_id IS DISTINCT FROM OLD.preceding_bill_id) THEN
    RAISE EXCEPTION 'a submitted bill is frozen: return it to edit';
  END IF;
  IF OLD.status <> 'draft' AND NEW.status <> 'draft' AND (
      NEW.content_hash IS DISTINCT FROM OLD.content_hash
      OR NEW.submitted_by IS DISTINCT FROM OLD.submitted_by
      OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at) THEN
    RAISE EXCEPTION 'a submitted bill keeps what its sign-off binds to';
  END IF;
  IF OLD.status = 'draft' AND NEW.status = 'draft' THEN
    RETURN NEW;
  END IF;
  IF OLD.status = 'draft' AND NEW.status = 'submitted' THEN
    IF NEW.supplier_id <> OLD.supplier_id
      OR NEW.gross_total <> OLD.gross_total
      OR NEW.number IS DISTINCT FROM OLD.number THEN
      RAISE EXCEPTION 'submit does not change the content';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.status = 'submitted' AND NEW.status IN ('signed-off',
    'declined') THEN
    RETURN NEW;
  END IF;
  IF OLD.status = 'submitted' AND NEW.status = 'draft' THEN
    RETURN NEW;
  END IF;
  IF OLD.status = 'signed-off' AND NEW.status = 'booked' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'a bill cannot move from % to %', OLD.status,
    NEW.status;
END
$$;
CREATE TRIGGER bills_guard BEFORE INSERT OR UPDATE ON bills
  FOR EACH ROW EXECUTE FUNCTION bills_guard();
CREATE TRIGGER bills_no_delete BEFORE DELETE ON bills
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- The journal a bill was booked into, with the rule version that made it.
CREATE TABLE bill_postings (
  company_id uuid NOT NULL REFERENCES companies (id),
  bill_id uuid NOT NULL,
  journal_id uuid NOT NULL,
  rule_id text NOT NULL,
  rule_version integer NOT NULL,
  posted_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, bill_id),
  FOREIGN KEY (company_id, bill_id) REFERENCES bills (company_id, id),
  FOREIGN KEY (company_id, journal_id) REFERENCES journals (company_id, id)
);
CREATE TRIGGER bill_postings_append_only
  BEFORE UPDATE OR DELETE ON bill_postings
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- Payment batches: a proposal of booked bills to pay, signed off or
-- declined. No journal, no bank line, no file: the exporter is null.
CREATE TABLE payment_batches (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed',
    'signed-off', 'declined')),
  total bigint NOT NULL CHECK (total > 0),
  content_hash text NOT NULL CHECK (content_hash ~ '^[0-9a-f]{64}$'),
  proposed_by uuid NOT NULL,
  proposed_at timestamptz NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  CHECK (decided_by IS NULL OR decided_by <> proposed_by),
  CHECK ((status = 'proposed') = (decided_by IS NULL))
);
CREATE TABLE payment_batch_items (
  company_id uuid NOT NULL REFERENCES companies (id),
  batch_id uuid NOT NULL,
  line_no integer NOT NULL CHECK (line_no >= 1),
  bill_id uuid NOT NULL,
  supplier_id uuid NOT NULL,
  amount bigint NOT NULL CHECK (amount > 0),
  bank_version integer NOT NULL,
  live boolean NOT NULL DEFAULT true,
  PRIMARY KEY (company_id, batch_id, line_no),
  FOREIGN KEY (company_id, batch_id)
    REFERENCES payment_batches (company_id, id),
  FOREIGN KEY (company_id, bill_id) REFERENCES bills (company_id, id),
  FOREIGN KEY (company_id, supplier_id)
    REFERENCES suppliers (company_id, id)
);
-- One live proposal per bill.
CREATE UNIQUE INDEX payment_batch_items_one_live
  ON payment_batch_items (company_id, bill_id) WHERE live;

CREATE FUNCTION payment_batches_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'proposed' THEN
      RAISE EXCEPTION 'a payment batch starts as a proposal';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.entity_id <> OLD.entity_id OR NEW.total <> OLD.total
    OR NEW.content_hash <> OLD.content_hash
    OR NEW.proposed_by <> OLD.proposed_by THEN
    RAISE EXCEPTION 'a batch keeps its content';
  END IF;
  IF OLD.status = 'proposed' AND NEW.status IN ('signed-off',
    'declined') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'a payment batch cannot move from % to %', OLD.status,
    NEW.status;
END
$$;
CREATE TRIGGER payment_batches_guard
  BEFORE INSERT OR UPDATE ON payment_batches
  FOR EACH ROW EXECUTE FUNCTION payment_batches_guard();
CREATE TRIGGER payment_batches_no_delete
  BEFORE DELETE ON payment_batches
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

CREATE FUNCTION payment_batch_items_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
DECLARE
  b record;
  bs text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT status INTO bs FROM payment_batches
      WHERE company_id = NEW.company_id AND id = NEW.batch_id;
    SELECT x.status, x.kind, x.gross_total INTO b FROM bills x
      WHERE x.company_id = NEW.company_id AND x.id = NEW.bill_id;
    IF bs IS DISTINCT FROM 'proposed' THEN
      RAISE EXCEPTION 'items are added to a proposed batch only';
    END IF;
    IF b.status IS DISTINCT FROM 'booked' OR b.kind <> 'bill'
      OR b.gross_total <> NEW.amount THEN
      RAISE EXCEPTION 'a batch holds booked bills, in full';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'batch items are kept';
  END IF;
  IF NEW.company_id <> OLD.company_id OR NEW.batch_id <> OLD.batch_id
    OR NEW.line_no <> OLD.line_no OR NEW.bill_id <> OLD.bill_id
    OR NEW.supplier_id <> OLD.supplier_id OR NEW.amount <> OLD.amount
    OR NEW.bank_version <> OLD.bank_version THEN
    RAISE EXCEPTION 'a batch item keeps its content';
  END IF;
  IF OLD.live AND NOT NEW.live AND EXISTS (SELECT 1 FROM payment_batches p
    WHERE p.company_id = NEW.company_id AND p.id = NEW.batch_id
      AND p.status = 'declined') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'an item stops being live only when its batch is '
    'declined';
END
$$;
CREATE TRIGGER payment_batch_items_guard
  BEFORE INSERT OR UPDATE OR DELETE ON payment_batch_items
  FOR EACH ROW EXECUTE FUNCTION payment_batch_items_guard();

DO $$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['suppliers_guard()',
    'supplier_changes_guard()', 'bills_guard()',
    'payment_batches_guard()', 'payment_batch_items_guard()'] LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = pg_catalog, %I',
      f, current_schema());
  END LOOP;
END
$$;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['suppliers', 'document_reads',
    'supplier_change_requests',
    'supplier_verifications', 'bills', 'bill_postings',
    'payment_batches', 'payment_batch_items'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (company_id = '
      'app_company_id()) WITH CHECK (company_id = app_company_id())',
      t || '_tenant', t);
    EXECUTE format('GRANT SELECT, INSERT ON %I TO payroll_app', t);
  END LOOP;
END
$$;
GRANT UPDATE (name, name_ar, kind, trn, country, licence_no,
  licence_authority, address, active, bank_kind, bank_enc, bank_version)
  ON suppliers TO payroll_app;
GRANT UPDATE (status, decided_by, decided_at, applied_at)
  ON supplier_change_requests TO payroll_app;
GRANT UPDATE (supplier_id, status, number, issue_date, supply_date,
  due_date, currency, exchange_rate, net_total, vat_total, gross_total,
  facts, lines, po_reference, file_id, file_sha256, preceding_bill_id,
  content_hash, dup_override_reason, submitted_by, submitted_at,
  decided_by, decided_at, booked_at) ON bills TO payroll_app;
GRANT UPDATE (status, decided_by, decided_at) ON payment_batches
  TO payroll_app;
GRANT UPDATE (live) ON payment_batch_items TO payroll_app;
