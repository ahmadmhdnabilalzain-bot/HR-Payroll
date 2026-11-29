-- Finance slice A1b (spec 3.14, 3.3): GL batches and the daily head
-- anchor. A batch is an immutable, balanced set of lines for one
-- entity, built from the journals it names, with the client's export
-- code beside each account. Release, acknowledgement and tie-out come
-- with the release slice; nothing here changes after it is written.

CREATE TABLE gl_batches (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  target text NOT NULL CHECK (target ~ '^[a-z][a-z0-9-]{0,39}$'),
  -- "YYYY-MM" of the posting date of the journals it carries.
  period text NOT NULL CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  line_count integer NOT NULL CHECK (line_count >= 2),
  total_debit bigint NOT NULL CHECK (total_debit > 0),
  -- Lines with no export code yet: the batch cannot be released.
  unmapped_count integer NOT NULL CHECK (unmapped_count >= 0),
  hash text NOT NULL CHECK (hash ~ '^[0-9a-f]{64}$'),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id)
);

CREATE TABLE gl_batch_journals (
  company_id uuid NOT NULL REFERENCES companies (id),
  batch_id uuid NOT NULL,
  journal_id uuid NOT NULL,
  line_count integer NOT NULL CHECK (line_count >= 2),
  PRIMARY KEY (company_id, batch_id, journal_id),
  -- A journal is exported once.
  UNIQUE (company_id, journal_id),
  FOREIGN KEY (company_id, batch_id) REFERENCES gl_batches (company_id, id),
  FOREIGN KEY (company_id, journal_id) REFERENCES journals (company_id, id)
);

CREATE TABLE gl_batch_lines (
  company_id uuid NOT NULL REFERENCES companies (id),
  batch_id uuid NOT NULL,
  line_no integer NOT NULL CHECK (line_no >= 1),
  journal_id uuid NOT NULL,
  journal_line_no integer NOT NULL CHECK (journal_line_no >= 1),
  account_code text NOT NULL CHECK (account_code ~ '^[0-9]{4}$'),
  account_class text NOT NULL,
  ext_code text NOT NULL CHECK (char_length(ext_code) <= 40),
  debit bigint NOT NULL CHECK (debit >= 0),
  credit bigint NOT NULL CHECK (credit >= 0),
  department_id uuid,
  narrative text NOT NULL CHECK (char_length(narrative) <= 200),
  source_ref text NOT NULL CHECK (char_length(source_ref) <= 120),
  PRIMARY KEY (company_id, batch_id, line_no),
  FOREIGN KEY (company_id, batch_id) REFERENCES gl_batches (company_id, id),
  FOREIGN KEY (company_id, journal_id) REFERENCES journals (company_id, id),
  CHECK ((debit > 0) <> (credit > 0))
);

CREATE TRIGGER gl_batches_append_only
  BEFORE UPDATE OR DELETE ON gl_batches
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER gl_batch_journals_append_only
  BEFORE UPDATE OR DELETE ON gl_batch_journals
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER gl_batch_lines_append_only
  BEFORE UPDATE OR DELETE ON gl_batch_lines
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- A batch balances and agrees with its header, checked at commit.
CREATE FUNCTION gl_batches_balance() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
DECLARE
  bid uuid;
  h record;
  s record;
BEGIN
  IF TG_TABLE_NAME = 'gl_batches' THEN
    bid := NEW.id;
  ELSE
    bid := NEW.batch_id;
  END IF;
  SELECT line_count, total_debit INTO h FROM gl_batches
    WHERE company_id = NEW.company_id AND id = bid;
  SELECT count(*) AS n, COALESCE(sum(debit), 0)::numeric AS d,
    COALESCE(sum(credit), 0)::numeric AS c INTO s FROM gl_batch_lines
    WHERE company_id = NEW.company_id AND batch_id = bid;
  IF s.n <> h.line_count OR s.d <> s.c OR s.d <> h.total_debit THEN
    RAISE EXCEPTION 'GL batch % does not balance or does not match its '
      'header', bid;
  END IF;
  RETURN NULL;
END
$$;
CREATE CONSTRAINT TRIGGER gl_batches_balance
  AFTER INSERT ON gl_batches
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION gl_batches_balance();
CREATE CONSTRAINT TRIGGER gl_batch_lines_balance
  AFTER INSERT ON gl_batch_lines
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION gl_batches_balance();

-- The daily head anchor: the ledger head written into the audit chain
-- once per entity and Dubai calendar day. Reading it back finds a head
-- that was rewound after the anchor.
CREATE TABLE ledger_anchors (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  anchor_date date NOT NULL,
  chain_seq bigint NOT NULL CHECK (chain_seq >= 0),
  head_hash text NOT NULL CHECK (head_hash ~ '^[0-9a-f]{64}$'),
  audit_seq bigint NOT NULL CHECK (audit_seq >= 1),
  audit_hash text NOT NULL CHECK (audit_hash ~ '^[0-9a-f]{64}$'),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, entity_id, anchor_date),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id)
);
CREATE TRIGGER ledger_anchors_append_only
  BEFORE UPDATE OR DELETE ON ledger_anchors
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

DO $$
BEGIN
  EXECUTE format('ALTER FUNCTION gl_batches_balance() SET search_path = '
    'pg_catalog, %I', current_schema());
END
$$;

ALTER TABLE gl_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE gl_batches FORCE ROW LEVEL SECURITY;
ALTER TABLE gl_batch_journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE gl_batch_journals FORCE ROW LEVEL SECURITY;
ALTER TABLE gl_batch_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE gl_batch_lines FORCE ROW LEVEL SECURITY;
ALTER TABLE ledger_anchors ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_anchors FORCE ROW LEVEL SECURITY;

CREATE POLICY gl_batches_tenant ON gl_batches
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY gl_batch_journals_tenant ON gl_batch_journals
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY gl_batch_lines_tenant ON gl_batch_lines
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY ledger_anchors_tenant ON ledger_anchors
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON gl_batches, gl_batch_journals, gl_batch_lines,
  ledger_anchors TO payroll_app;
