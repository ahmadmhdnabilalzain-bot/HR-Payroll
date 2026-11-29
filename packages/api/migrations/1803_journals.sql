-- Finance slice A1a (spec 3.3): the double-entry sub-ledger core. A
-- journal and its lines are written once, in one transaction, and never
-- changed: no UPDATE or DELETE grant, a trigger that refuses both for
-- every role, a seal that refuses a line from a later transaction, a
-- deferred check that the journal balances, and a hash chain per entity
-- that finds any change made behind the application.
--
-- Drafts and source-file links (journal_drafts, journal_files) come
-- with the slices that write them (document reading, payables).
-- Trigger functions that read other tables pin their search_path to
-- this schema, as 605 does.

CREATE TABLE journal_series (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  series text NOT NULL CHECK (series ~ '^[A-Z]{1,4}$'),
  last_number bigint NOT NULL DEFAULT 0 CHECK (last_number >= 0),
  PRIMARY KEY (company_id, entity_id, series),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id)
);

-- The head of each entity's chain. It needs UPDATE (as audit_heads
-- does), so the runtime role could rewind it; the trigger below only
-- lets it move forward by one, and the daily anchor in the audit chain
-- limits the rest (the same accepted risk as audit, spec 3.3).
CREATE TABLE ledger_heads (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  seq bigint NOT NULL DEFAULT 0 CHECK (seq >= 0),
  hash text NOT NULL CHECK (hash ~ '^[0-9a-f]{64}$'),
  PRIMARY KEY (company_id, entity_id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id)
);

CREATE TABLE journals (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  series text NOT NULL CHECK (series ~ '^[A-Z]{1,4}$'),
  number bigint NOT NULL CHECK (number >= 1),
  entry_date date NOT NULL,
  posting_date date NOT NULL,
  period_year smallint NOT NULL,
  period_month smallint NOT NULL,
  -- "YYYY-MM": the period an event belonged to when it was moved on.
  original_period text CHECK (original_period IS NULL
    OR original_period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  currency text NOT NULL DEFAULT 'AED' CHECK (currency = 'AED'),
  origin text NOT NULL CHECK (origin IN ('system', 'manual')),
  source_type text NOT NULL CHECK (source_type ~ '^[a-z][a-z0-9-]{1,39}$'),
  source_id text NOT NULL CHECK (source_id ~ '^[A-Za-z0-9._:-]{1,80}$'),
  -- A1b fills the rule; both or neither.
  rule_id text CHECK (rule_id IS NULL OR rule_id ~ '^[a-z][a-z0-9-]{1,59}$'),
  rule_version integer CHECK (rule_version IS NULL OR rule_version >= 1),
  reverses_id uuid,
  memo text CHECK (memo IS NULL OR char_length(memo) BETWEEN 1 AND 500),
  file_ids uuid[] NOT NULL DEFAULT '{}',
  created_by uuid NOT NULL,
  prepared_by uuid,
  signed_off_by uuid,
  line_count integer NOT NULL CHECK (line_count >= 2),
  total_debit bigint NOT NULL CHECK (total_debit > 0),
  -- Set by the database, never by the caller (see journals_set_tx).
  tx_id bigint NOT NULL,
  detail_digest text CHECK (detail_digest IS NULL
    OR detail_digest ~ '^[0-9a-f]{64}$'),
  chain_seq bigint NOT NULL CHECK (chain_seq >= 1),
  prev_hash text NOT NULL CHECK (prev_hash ~ '^[0-9a-f]{64}$'),
  hash text NOT NULL CHECK (hash ~ '^[0-9a-f]{64}$'),
  hash_version smallint NOT NULL DEFAULT 1 CHECK (hash_version = 1),
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  UNIQUE (company_id, id, entity_id),
  UNIQUE (company_id, entity_id, series, number),
  UNIQUE (company_id, entity_id, chain_seq),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  FOREIGN KEY (company_id, reverses_id, entity_id)
    REFERENCES journals (company_id, id, entity_id),
  CHECK (period_year = extract(year FROM posting_date)
    AND period_month = extract(month FROM posting_date)),
  CHECK ((rule_id IS NULL) = (rule_version IS NULL)),
  CHECK (reverses_id IS NULL OR reverses_id <> id),
  -- A person's entry is prepared by one and signed off by another;
  -- a system posting carries the sign-off of its source event.
  CHECK (origin = 'system' OR (prepared_by IS NOT NULL
    AND signed_off_by IS NOT NULL AND prepared_by <> signed_off_by)),
  CHECK (original_period IS NULL
    OR original_period <> to_char(posting_date, 'YYYY-MM'))
);
-- One reversal per journal.
CREATE UNIQUE INDEX journals_one_reversal
  ON journals (company_id, reverses_id) WHERE reverses_id IS NOT NULL;

CREATE TABLE journal_lines (
  company_id uuid NOT NULL REFERENCES companies (id),
  journal_id uuid NOT NULL,
  entity_id uuid NOT NULL,
  line_no integer NOT NULL CHECK (line_no >= 1),
  account_code text NOT NULL,
  debit bigint NOT NULL CHECK (debit >= 0),
  credit bigint NOT NULL CHECK (credit >= 0),
  -- Copied from the account at post time (journal_lines_seal).
  account_class text NOT NULL CHECK (account_class IN ('normal',
    'pay-confidential', 'tax', 'clearing')),
  source_type text NOT NULL CHECK (source_type ~ '^[a-z][a-z0-9-]{1,39}$'),
  source_id text NOT NULL CHECK (source_id ~ '^[A-Za-z0-9._:-]{1,80}$'),
  -- Dimensions (spec 3.5). Branch and cost centre have no column until
  -- tenant configuration creates them (Appendix D2).
  department_id uuid,
  employee_ref text CHECK (employee_ref IS NULL
    OR employee_ref ~ '^[A-Za-z0-9._:-]{8,120}$'),
  project_id uuid,
  business_line text,
  tax_code text,
  vat_amount bigint CHECK (vat_amount IS NULL OR vat_amount >= 0),
  -- Who decided a line whose account default was `undetermined`.
  tax_decided_by uuid,
  PRIMARY KEY (company_id, journal_id, line_no),
  FOREIGN KEY (company_id, journal_id, entity_id)
    REFERENCES journals (company_id, id, entity_id),
  FOREIGN KEY (company_id, entity_id, account_code)
    REFERENCES ledger_accounts (company_id, entity_id, code),
  FOREIGN KEY (company_id, department_id)
    REFERENCES departments (company_id, id),
  FOREIGN KEY (company_id, tax_code) REFERENCES tax_codes (company_id, code),
  CHECK ((debit > 0) <> (credit > 0)),
  CHECK (vat_amount IS NULL OR tax_code IS NOT NULL),
  CHECK (tax_decided_by IS NULL OR tax_code IS NOT NULL),
  -- A person is never a dimension of a pay line (spec 3.3).
  CHECK (account_class <> 'pay-confidential' OR employee_ref IS NULL)
);

-- The sealed detail (a pay journal's per-person lines), written with
-- its journal. The digest of the sealed text is inside the journal's
-- hash, so the detail cannot change and a later erasure can destroy the
-- key without breaking the chain.
CREATE TABLE journal_detail (
  company_id uuid NOT NULL REFERENCES companies (id),
  journal_id uuid NOT NULL,
  body_enc text NOT NULL,
  digest text NOT NULL CHECK (digest ~ '^[0-9a-f]{64}$'),
  PRIMARY KEY (company_id, journal_id),
  FOREIGN KEY (company_id, journal_id) REFERENCES journals (company_id, id)
);

-- Every row is written once. The same function refuses UPDATE, DELETE
-- and TRUNCATE; the grants below give the runtime role neither.
CREATE TRIGGER journals_append_only
  BEFORE UPDATE OR DELETE ON journals
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER journal_lines_append_only
  BEFORE UPDATE OR DELETE ON journal_lines
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER journal_detail_append_only
  BEFORE UPDATE OR DELETE ON journal_detail
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER journals_no_truncate
  BEFORE TRUNCATE ON journals
  FOR EACH STATEMENT EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER journal_lines_no_truncate
  BEFORE TRUNCATE ON journal_lines
  FOR EACH STATEMENT EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER journal_detail_no_truncate
  BEFORE TRUNCATE ON journal_detail
  FOR EACH STATEMENT EXECUTE FUNCTION ledger_append_only();

-- The caller never sets the transaction id: the database does.
CREATE FUNCTION journals_set_tx() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
BEGIN
  NEW.tx_id := txid_current();
  RETURN NEW;
END
$$;
CREATE TRIGGER journals_set_tx
  BEFORE INSERT ON journals
  FOR EACH ROW EXECUTE FUNCTION journals_set_tx();

-- A line, or the sealed detail, may only join a journal created in the
-- same transaction: a later transaction cannot add balancing lines to
-- an old journal. The account must be active and serve the entity's
-- mode; its class is copied here, so the caller cannot misstate it.
CREATE FUNCTION journal_lines_seal() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
DECLARE
  j record;
  a record;
BEGIN
  SELECT tx_id, entity_id, detail_digest INTO j FROM journals
    WHERE company_id = NEW.company_id AND id = NEW.journal_id;
  IF NOT FOUND OR j.tx_id <> txid_current() THEN
    RAISE EXCEPTION 'a journal takes its lines in the transaction that '
      'created it';
  END IF;
  IF TG_TABLE_NAME = 'journal_detail' THEN
    IF j.detail_digest IS DISTINCT FROM NEW.digest THEN
      RAISE EXCEPTION 'the sealed detail does not match its journal';
    END IF;
    RETURN NEW;
  END IF;
  SELECT x.class, x.active, x.modes, e.mode INTO a
    FROM ledger_accounts x
    JOIN ledger_entities e ON e.company_id = x.company_id
      AND e.id = x.entity_id
    WHERE x.company_id = NEW.company_id AND x.entity_id = NEW.entity_id
      AND x.code = NEW.account_code;
  IF NOT FOUND OR NOT a.active OR NOT (a.mode = ANY (a.modes)) THEN
    RAISE EXCEPTION 'account % is not open for posting', NEW.account_code;
  END IF;
  IF NEW.business_line IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM ledger_dimension_values v
    WHERE v.company_id = NEW.company_id AND v.kind = 'business-line'
      AND v.code = NEW.business_line AND v.active) THEN
    RAISE EXCEPTION 'business line % is not defined', NEW.business_line;
  END IF;
  NEW.account_class := a.class;
  RETURN NEW;
END
$$;
CREATE TRIGGER journal_lines_seal
  BEFORE INSERT ON journal_lines
  FOR EACH ROW EXECUTE FUNCTION journal_lines_seal();
CREATE TRIGGER journal_detail_seal
  BEFORE INSERT ON journal_detail
  FOR EACH ROW EXECUTE FUNCTION journal_lines_seal();

-- Checked at commit, from both tables, so a header with no lines and a
-- line with no header both fail: the lines match the header's count and
-- total, debits equal credits, and a reversal mirrors its original.
CREATE FUNCTION journals_balance() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
DECLARE
  jid uuid;
  h record;
  s record;
BEGIN
  IF TG_TABLE_NAME = 'journals' THEN
    jid := NEW.id;
  ELSE
    jid := NEW.journal_id;
  END IF;
  SELECT line_count, total_debit, reverses_id INTO h FROM journals
    WHERE company_id = NEW.company_id AND id = jid;
  SELECT count(*) AS n, COALESCE(sum(debit), 0)::numeric AS d,
    COALESCE(sum(credit), 0)::numeric AS c INTO s FROM journal_lines
    WHERE company_id = NEW.company_id AND journal_id = jid;
  IF s.n <> h.line_count OR s.d <> s.c OR s.d <> h.total_debit THEN
    RAISE EXCEPTION 'journal % does not balance: % lines, debit %, '
      'credit %, header says % lines and %', jid, s.n, s.d, s.c,
      h.line_count, h.total_debit;
  END IF;
  IF h.reverses_id IS NOT NULL THEN
    IF (SELECT o.reverses_id IS NOT NULL FROM journals o
      WHERE o.company_id = NEW.company_id AND o.id = h.reverses_id) THEN
      RAISE EXCEPTION 'a reversal mirrors one journal that is not itself '
        'a reversal';
    END IF;
    -- Line by line: same account, dimensions, tax and source, sides
    -- swapped, in the same order.
    IF (SELECT count(*) FROM journal_lines r
      JOIN journal_lines o ON o.company_id = r.company_id
        AND o.journal_id = h.reverses_id AND o.line_no = r.line_no
      WHERE r.company_id = NEW.company_id AND r.journal_id = jid
        AND r.account_code = o.account_code AND r.debit = o.credit
        AND r.credit = o.debit AND r.source_type = o.source_type
        AND r.source_id = o.source_id
        AND r.department_id IS NOT DISTINCT FROM o.department_id
        AND r.employee_ref IS NOT DISTINCT FROM o.employee_ref
        AND r.project_id IS NOT DISTINCT FROM o.project_id
        AND r.business_line IS NOT DISTINCT FROM o.business_line
        AND r.tax_code IS NOT DISTINCT FROM o.tax_code
        AND r.vat_amount IS NOT DISTINCT FROM o.vat_amount
        AND r.tax_decided_by IS NOT DISTINCT FROM o.tax_decided_by)
      <> h.line_count
      OR h.line_count <> (SELECT o.line_count FROM journals o
        WHERE o.company_id = NEW.company_id AND o.id = h.reverses_id) THEN
      RAISE EXCEPTION 'a reversal mirrors one journal that is not itself '
        'a reversal, line by line';
    END IF;
  END IF;
  RETURN NULL;
END
$$;
CREATE CONSTRAINT TRIGGER journals_balance
  AFTER INSERT ON journals
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION journals_balance();
CREATE CONSTRAINT TRIGGER journal_lines_balance
  AFTER INSERT ON journal_lines
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION journals_balance();

-- A new counter starts at zero and a new head at the genesis hash: the
-- app role cannot seed them at will.
CREATE FUNCTION ledger_counters_start() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
BEGIN
  IF TG_TABLE_NAME = 'journal_series' THEN
    IF NEW.last_number <> 0 THEN
      RAISE EXCEPTION 'a journal series starts at zero';
    END IF;
  ELSIF NEW.seq <> 0 OR NEW.hash <> repeat('0', 64) THEN
    RAISE EXCEPTION 'a ledger head starts at the genesis hash';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER journal_series_start
  BEFORE INSERT ON journal_series
  FOR EACH ROW EXECUTE FUNCTION ledger_counters_start();
CREATE TRIGGER ledger_heads_start
  BEFORE INSERT ON ledger_heads
  FOR EACH ROW EXECUTE FUNCTION ledger_counters_start();

-- A series only counts up by one; a head only moves forward by one.
CREATE FUNCTION ledger_counters_forward() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
BEGIN
  IF TG_TABLE_NAME = 'journal_series' THEN
    IF NEW.last_number <> OLD.last_number + 1 THEN
      RAISE EXCEPTION 'a journal series counts up by one';
    END IF;
  ELSIF NEW.seq <> OLD.seq + 1 THEN
    RAISE EXCEPTION 'a ledger head moves forward by one';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER journal_series_forward
  BEFORE UPDATE ON journal_series
  FOR EACH ROW EXECUTE FUNCTION ledger_counters_forward();
CREATE TRIGGER ledger_heads_forward
  BEFORE UPDATE ON ledger_heads
  FOR EACH ROW EXECUTE FUNCTION ledger_counters_forward();

DO $$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['journal_lines_seal()', 'journals_balance()']
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = pg_catalog, %I',
      f, current_schema());
  END LOOP;
  FOREACH f IN ARRAY ARRAY['journals_set_tx()',
    'ledger_counters_forward()', 'ledger_counters_start()'] LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = pg_catalog', f);
  END LOOP;
END
$$;

ALTER TABLE journal_series ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_series FORCE ROW LEVEL SECURITY;
ALTER TABLE ledger_heads ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_heads FORCE ROW LEVEL SECURITY;
ALTER TABLE journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE journals FORCE ROW LEVEL SECURITY;
ALTER TABLE journal_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_lines FORCE ROW LEVEL SECURITY;
ALTER TABLE journal_detail ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_detail FORCE ROW LEVEL SECURITY;

CREATE POLICY journal_series_tenant ON journal_series
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY ledger_heads_tenant ON ledger_heads
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY journals_tenant ON journals
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY journal_lines_tenant ON journal_lines
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY journal_detail_tenant ON journal_detail
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

-- Journals, lines and detail: write once. Counters: the one column
-- that moves. No DELETE anywhere.
GRANT SELECT, INSERT ON journals, journal_lines, journal_detail
  TO payroll_app;
GRANT SELECT, INSERT ON journal_series, ledger_heads TO payroll_app;
GRANT UPDATE (last_number) ON journal_series TO payroll_app;
GRANT UPDATE (seq, hash) ON ledger_heads TO payroll_app;
