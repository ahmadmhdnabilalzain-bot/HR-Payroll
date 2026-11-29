-- Finance slice A1b (spec 3.6, 3.11, Appendix B): posting rules,
-- the outbox, the payroll stream, manual journal drafts, period close
-- requests, and the database ties for A1a's open points:
--
--   * the posting worker is one pinned service user per company, never
--     an API key (a system journal is created by that user alone, once
--     a company has pinned one);
--   * a manual journal needs a prepare, a sign-off by someone else and
--     a post row in `finance_actions` that match its people;
--   * a system journal that names a preparer or a sign-off matches its
--     outbox event;
--   * a period moves only under an approved close request made by one
--     person and approved by another in a step-up session;
--   * `recorded_at` is the database's own clock (the caller's stamp is
--     inside the hash, so it is reported against, not replaced).
--
-- Every new table: tenant RLS, no DELETE grant, column-level UPDATE.

-- The pinned posting worker. Insert only: no UPDATE or DELETE grant, a
-- trigger that refuses both for every role.
CREATE TABLE finance_posting_workers (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  user_id uuid NOT NULL,
  set_by uuid NOT NULL,
  set_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, user_id)
    REFERENCES memberships (company_id, user_id)
);

CREATE FUNCTION finance_posting_workers_pin() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users u WHERE u.id = NEW.user_id
    AND u.kind = 'service') THEN
    RAISE EXCEPTION 'the posting worker is a service user';
  END IF;
  IF EXISTS (SELECT 1 FROM api_keys k
    WHERE k.service_user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'an API key user cannot be the posting worker';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM memberships m
    WHERE m.company_id = NEW.company_id AND m.user_id = NEW.set_by
      AND m.role = 'owner') THEN
    RAISE EXCEPTION 'only a company owner pins the posting worker';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER finance_posting_workers_pin
  BEFORE INSERT ON finance_posting_workers
  FOR EACH ROW EXECUTE FUNCTION finance_posting_workers_pin();
CREATE TRIGGER finance_posting_workers_fixed
  BEFORE UPDATE OR DELETE ON finance_posting_workers
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- Rule versions. A rule is data (spec 3.6); a version never changes
-- once written, only its decision does. A version a person proposed
-- becomes active only when a different person signs it off in a
-- step-up session; a built-in version ships with the product.
CREATE TABLE posting_rule_versions (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  rule_id text NOT NULL CHECK (rule_id ~ '^[a-z][a-z0-9-]{1,59}$'),
  version integer NOT NULL CHECK (version >= 1),
  event text NOT NULL CHECK (event IN ('pay-run', 'pay-run-correction',
    'final-settlement')),
  definition jsonb NOT NULL CHECK (jsonb_typeof(definition) = 'object'),
  definition_hash text NOT NULL CHECK (definition_hash ~ '^[0-9a-f]{64}$'),
  effective_from date NOT NULL,
  builtin boolean NOT NULL DEFAULT false,
  status text NOT NULL CHECK (status IN ('proposed', 'active',
    'declined')),
  proposed_by uuid NOT NULL,
  proposed_at timestamptz NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  step_up_checked boolean NOT NULL DEFAULT false,
  PRIMARY KEY (company_id, entity_id, rule_id, version),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  CHECK (decided_by IS NULL OR decided_by <> proposed_by),
  CHECK (builtin OR (status = 'proposed') = (decided_by IS NULL)),
  CHECK (NOT builtin OR status = 'active'),
  -- A person's version is active only by a second person, stepped up.
  CHECK (builtin OR status <> 'active' OR step_up_checked)
);

CREATE FUNCTION posting_rule_versions_move() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF NEW.company_id <> OLD.company_id OR NEW.entity_id <> OLD.entity_id
    OR NEW.rule_id <> OLD.rule_id OR NEW.version <> OLD.version
    OR NEW.definition <> OLD.definition
    OR NEW.definition_hash <> OLD.definition_hash
    OR NEW.effective_from <> OLD.effective_from
    OR NEW.builtin <> OLD.builtin OR NEW.proposed_by <> OLD.proposed_by
    OR NEW.event <> OLD.event THEN
    RAISE EXCEPTION 'a rule version never changes: propose a new one';
  END IF;
  IF OLD.status <> 'proposed' THEN
    RAISE EXCEPTION 'a decided rule version is final';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER posting_rule_versions_move
  BEFORE UPDATE ON posting_rule_versions
  FOR EACH ROW EXECUTE FUNCTION posting_rule_versions_move();
CREATE TRIGGER posting_rule_versions_no_delete
  BEFORE DELETE ON posting_rule_versions
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- The outbox: one row per approved event, written by the approving
-- module in its own transaction. Never updated. The payload is sealed
-- with the company key (totals by term, no person).
CREATE TABLE posting_events (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  source_type text NOT NULL CHECK (source_type ~ '^[a-z][a-z0-9-]{1,39}$'),
  source_id text NOT NULL CHECK (source_id ~ '^[A-Za-z0-9._:-]{1,80}$'),
  revision integer NOT NULL CHECK (revision >= 1),
  event text NOT NULL CHECK (event IN ('pay-run', 'pay-run-correction',
    'final-settlement')),
  entry_date date NOT NULL,
  payload_enc text NOT NULL,
  prepared_by uuid NOT NULL,
  signed_off_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  UNIQUE (company_id, source_type, source_id, revision),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  CHECK (prepared_by <> signed_off_by)
);
CREATE TRIGGER posting_events_append_only
  BEFORE UPDATE OR DELETE ON posting_events
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- The posted-once anchor: an event has at most one journal. Racing
-- workers lose on this key, not on a read.
CREATE TABLE posting_journals (
  company_id uuid NOT NULL REFERENCES companies (id),
  event_id uuid NOT NULL,
  journal_id uuid NOT NULL,
  rule_id text NOT NULL,
  rule_version integer NOT NULL,
  posted_by uuid NOT NULL,
  posted_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, event_id),
  UNIQUE (company_id, journal_id),
  FOREIGN KEY (company_id, event_id)
    REFERENCES posting_events (company_id, id),
  FOREIGN KEY (company_id, journal_id)
    REFERENCES journals (company_id, id)
);
CREATE TRIGGER posting_journals_append_only
  BEFORE UPDATE OR DELETE ON posting_journals
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- What could not post, with the fix named. No pay amount or name.
CREATE TABLE posting_exceptions (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  event_id uuid NOT NULL,
  code text NOT NULL CHECK (code ~ '^[A-Z][A-Z0-9_]{1,39}$'),
  detail text NOT NULL CHECK (char_length(detail) <= 200),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open',
    'resolved')),
  created_at timestamptz NOT NULL,
  resolved_at timestamptz,
  FOREIGN KEY (company_id, event_id)
    REFERENCES posting_events (company_id, id),
  CHECK ((status = 'resolved') = (resolved_at IS NOT NULL))
);
CREATE UNIQUE INDEX posting_exceptions_one_open
  ON posting_exceptions (company_id, event_id) WHERE status = 'open';

-- The pay-side record: which pay run (and revision) became which
-- journal. `pay_runs` itself is never changed (pay_runs_draft_only).
CREATE TABLE payroll_postings (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  pay_run_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('pay-run', 'final-settlement')),
  revision integer NOT NULL CHECK (revision >= 1),
  event_id uuid NOT NULL,
  journal_id uuid NOT NULL,
  -- The journal of the revision this one replaced, reversed with it.
  reverses_journal_id uuid,
  posted_at timestamptz NOT NULL,
  UNIQUE (company_id, pay_run_id, kind, revision),
  UNIQUE (company_id, event_id),
  FOREIGN KEY (company_id, pay_run_id)
    REFERENCES pay_runs (company_id, id),
  FOREIGN KEY (company_id, event_id)
    REFERENCES posting_events (company_id, id),
  FOREIGN KEY (company_id, journal_id) REFERENCES journals (company_id, id)
);
CREATE TRIGGER payroll_postings_append_only
  BEFORE UPDATE OR DELETE ON payroll_postings
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- A manual journal waiting for its sign-off and its post. The content
-- is the wire form (amounts as strings); its hash is what the prepare,
-- the sign-off and the post all bind to.
CREATE TABLE journal_drafts (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  entry jsonb NOT NULL CHECK (jsonb_typeof(entry) = 'object'),
  entry_hash text NOT NULL CHECK (entry_hash ~ '^[0-9a-f]{64}$'),
  total_debit bigint NOT NULL CHECK (total_debit >= 0),
  status text NOT NULL DEFAULT 'prepared' CHECK (status IN ('prepared',
    'signed-off', 'declined', 'posted')),
  prepared_by uuid NOT NULL,
  prepared_at timestamptz NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  journal_id uuid,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  FOREIGN KEY (company_id, journal_id) REFERENCES journals (company_id, id),
  CHECK (decided_by IS NULL OR decided_by <> prepared_by),
  CHECK ((status = 'posted') = (journal_id IS NOT NULL))
);
CREATE FUNCTION journal_drafts_move() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.entity_id <> OLD.entity_id OR NEW.entry <> OLD.entry
    OR NEW.entry_hash <> OLD.entry_hash
    OR NEW.total_debit <> OLD.total_debit
    OR NEW.prepared_by <> OLD.prepared_by THEN
    RAISE EXCEPTION 'a draft keeps its content: prepare a new one';
  END IF;
  IF NOT ((OLD.status = 'prepared'
      AND NEW.status IN ('signed-off', 'declined'))
    OR (OLD.status = 'signed-off' AND NEW.status = 'posted')) THEN
    RAISE EXCEPTION 'a draft cannot move from % to %', OLD.status,
      NEW.status;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER journal_drafts_move
  BEFORE UPDATE ON journal_drafts
  FOR EACH ROW EXECUTE FUNCTION journal_drafts_move();
CREATE TRIGGER journal_drafts_no_delete
  BEFORE DELETE ON journal_drafts
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- A request to move a period one step. Two people: the requester holds
-- close-period; a different holder approves in a step-up session
-- (spine subject `period-close`). The move runs from the approval.
CREATE TABLE period_close_requests (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  period_year smallint NOT NULL CHECK (period_year BETWEEN 2000 AND 2200),
  period_month smallint NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  target text NOT NULL CHECK (target IN ('soft-closed', 'closed')),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested',
    'approved', 'declined', 'cancelled')),
  requested_by uuid NOT NULL,
  requested_at timestamptz NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  step_up_checked boolean NOT NULL DEFAULT false,
  executed_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  CHECK ((status IN ('requested', 'cancelled')) = (decided_by IS NULL)),
  CHECK (decided_by IS NULL OR decided_by <> requested_by),
  CHECK (status <> 'approved' OR step_up_checked),
  CHECK (executed_at IS NULL OR status = 'approved')
);
CREATE UNIQUE INDEX period_close_requests_one_open
  ON period_close_requests (company_id, entity_id, period_year,
    period_month, target) WHERE status = 'requested';

CREATE FUNCTION period_close_requests_move() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.entity_id <> OLD.entity_id
    OR NEW.period_year <> OLD.period_year
    OR NEW.period_month <> OLD.period_month OR NEW.target <> OLD.target
    OR NEW.requested_by <> OLD.requested_by THEN
    RAISE EXCEPTION 'a close request keeps its period and target';
  END IF;
  IF OLD.executed_at IS NOT NULL THEN
    RAISE EXCEPTION 'an executed close request is final';
  END IF;
  IF OLD.status = 'requested' THEN
    IF NEW.status = 'requested' THEN
      RAISE EXCEPTION 'a close request waits for a decision';
    END IF;
  ELSIF NOT (OLD.status = 'approved' AND NEW.status = 'approved'
    AND NEW.executed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'a decided close request is final';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER period_close_requests_move
  BEFORE UPDATE ON period_close_requests
  FOR EACH ROW EXECUTE FUNCTION period_close_requests_move();
CREATE TRIGGER period_close_requests_no_delete
  BEFORE DELETE ON period_close_requests
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

-- A period moves forward only under an approved, unspent close
-- request for exactly that move (reopen has its own exception).
CREATE OR REPLACE FUNCTION ledger_periods_move() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
DECLARE
  req uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status NOT IN ('open', 'soft-closed') THEN
      RAISE EXCEPTION 'a period starts open or soft-closed';
    END IF;
  ELSE
    IF OLD.status = 'closed' THEN
      RAISE EXCEPTION 'a closed period is final';
    END IF;
    IF NOT ((OLD.status = 'open' AND NEW.status = 'soft-closed')
      OR (OLD.status = 'soft-closed' AND NEW.status IN ('open',
        'closed'))) THEN
      RAISE EXCEPTION 'a period cannot move from % to %', OLD.status,
        NEW.status;
    END IF;
    IF NEW.status = 'open' THEN
      IF NEW.reason IS NULL OR NOT EXISTS (
        SELECT 1 FROM lock_exceptions x
        WHERE x.company_id = NEW.company_id
          AND x.entity_id = NEW.entity_id
          AND x.kind = 'reopen' AND x.status = 'signed-off'
          AND x.period_year = NEW.year AND x.period_month = NEW.month) THEN
        RAISE EXCEPTION 'reopening needs a reason and a signed-off lock '
          'exception';
      END IF;
      RETURN NEW;
    END IF;
  END IF;
  IF NEW.status = 'open' THEN
    RETURN NEW;
  END IF;
  SELECT r.id INTO req FROM period_close_requests r
    WHERE r.company_id = NEW.company_id AND r.entity_id = NEW.entity_id
      AND r.period_year = NEW.year AND r.period_month = NEW.month
      AND r.target = NEW.status AND r.status = 'approved'
      AND r.step_up_checked AND r.executed_at IS NULL
      AND r.decided_by <> r.requested_by
    ORDER BY r.decided_at LIMIT 1 FOR UPDATE;
  IF req IS NULL THEN
    RAISE EXCEPTION 'closing a period needs a signed-off request from '
      'two people';
  END IF;
  UPDATE period_close_requests SET executed_at = clock_timestamp()
    WHERE id = req;
  RETURN NEW;
END
$$;

-- A row starts in its first state, for every role: the move triggers
-- above guard UPDATEs only, so a raw INSERT of an already approved
-- request, a signed-off draft or an active rule would skip the second
-- person. A built-in rule is the one exception: version 1 of the two
-- rules that ship with the product, from the epoch date.
CREATE FUNCTION posting_starts() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF TG_TABLE_NAME = 'period_close_requests' THEN
    IF NEW.status <> 'requested' OR NEW.decided_by IS NOT NULL
      OR NEW.decided_at IS NOT NULL OR NEW.executed_at IS NOT NULL
      OR NEW.step_up_checked THEN
      RAISE EXCEPTION 'a close request starts as requested and '
        'undecided';
    END IF;
  ELSIF TG_TABLE_NAME = 'journal_drafts' THEN
    IF NEW.status <> 'prepared' OR NEW.decided_by IS NOT NULL
      OR NEW.decided_at IS NOT NULL OR NEW.journal_id IS NOT NULL THEN
      RAISE EXCEPTION 'a journal draft starts as prepared and undecided';
    END IF;
  ELSIF NEW.builtin THEN
    IF NEW.version <> 1 OR NEW.status <> 'active'
      OR NEW.rule_id NOT IN ('pay-run', 'final-settlement')
      OR NEW.effective_from <> DATE '2000-01-01'
      OR NEW.decided_by IS NOT NULL THEN
      RAISE EXCEPTION 'only version 1 of a shipped rule is built in';
    END IF;
  ELSIF NEW.status <> 'proposed' OR NEW.decided_by IS NOT NULL
    OR NEW.decided_at IS NOT NULL OR NEW.step_up_checked THEN
    RAISE EXCEPTION 'a rule version starts as proposed and undecided';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER period_close_requests_start
  BEFORE INSERT ON period_close_requests
  FOR EACH ROW EXECUTE FUNCTION posting_starts();
CREATE TRIGGER journal_drafts_start
  BEFORE INSERT ON journal_drafts
  FOR EACH ROW EXECUTE FUNCTION posting_starts();
CREATE TRIGGER posting_rule_versions_start
  BEFORE INSERT ON posting_rule_versions
  FOR EACH ROW EXECUTE FUNCTION posting_starts();

-- Database time, beside the caller's stamp (which is inside the hash).
ALTER TABLE journals ADD COLUMN recorded_at timestamptz NOT NULL
  DEFAULT clock_timestamp();
CREATE OR REPLACE FUNCTION journals_set_tx() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
BEGIN
  NEW.tx_id := txid_current();
  NEW.recorded_at := clock_timestamp();
  RETURN NEW;
END
$$;
ALTER FUNCTION journals_set_tx() SET search_path = pg_catalog;

-- The post row names its journal, so the database can tie a manual
-- journal to the three people behind it.
ALTER TABLE finance_actions ADD COLUMN journal_id uuid;
ALTER TABLE finance_actions ADD FOREIGN KEY (company_id, journal_id)
  REFERENCES journals (company_id, id);

-- Who made a journal, checked at commit (the post row is written after
-- the journal). Manual: a prepare, a sign-off and a post by exactly the
-- people the header names. System: the pinned worker, and any named
-- preparer and sign-off equal the outbox event's.
CREATE FUNCTION journals_people_guard() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
DECLARE
  pinned uuid;
  ticket text;
BEGIN
  IF NEW.origin = 'manual' THEN
    SELECT a.subject_id INTO ticket FROM finance_actions a
      WHERE a.company_id = NEW.company_id AND a.action = 'post'
        AND a.journal_id = NEW.id AND a.user_id = NEW.created_by
        AND a.subject_type = 'manual-journal';
    IF ticket IS NULL
      OR NOT EXISTS (SELECT 1 FROM finance_actions p
        WHERE p.company_id = NEW.company_id
          AND p.subject_type = 'manual-journal' AND p.subject_id = ticket
          AND p.action = 'prepare' AND p.user_id = NEW.prepared_by)
      OR NOT EXISTS (SELECT 1 FROM finance_actions s
        WHERE s.company_id = NEW.company_id
          AND s.subject_type = 'manual-journal' AND s.subject_id = ticket
          AND s.action = 'sign-off' AND s.user_id = NEW.signed_off_by) THEN
      RAISE EXCEPTION 'a manual journal needs its prepare, sign-off and '
        'post by the people it names';
    END IF;
    RETURN NULL;
  END IF;
  SELECT w.user_id INTO pinned FROM finance_posting_workers w
    WHERE w.company_id = NEW.company_id;
  IF pinned IS NOT NULL AND NEW.created_by <> pinned THEN
    RAISE EXCEPTION 'a system journal is made by the posting worker';
  END IF;
  IF (NEW.prepared_by IS NOT NULL OR NEW.signed_off_by IS NOT NULL)
    AND NOT EXISTS (SELECT 1 FROM posting_journals pj
      JOIN posting_events e ON e.company_id = pj.company_id
        AND e.id = pj.event_id
      WHERE pj.company_id = NEW.company_id AND pj.journal_id = NEW.id
        AND e.prepared_by IS NOT DISTINCT FROM NEW.prepared_by
        AND e.signed_off_by IS NOT DISTINCT FROM NEW.signed_off_by) THEN
    RAISE EXCEPTION 'a system journal carries the people of its event';
  END IF;
  RETURN NULL;
END
$$;
CREATE CONSTRAINT TRIGGER journals_who_guard
  AFTER INSERT ON journals
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION journals_people_guard();

DO $$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['finance_posting_workers_pin()',
    'journals_people_guard()'] LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = pg_catalog, %I',
      f, current_schema());
  END LOOP;
  EXECUTE format('ALTER FUNCTION ledger_periods_move() SET search_path = '
    'pg_catalog, %I', current_schema());
END
$$;

ALTER TABLE finance_posting_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance_posting_workers FORCE ROW LEVEL SECURITY;
ALTER TABLE posting_rule_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE posting_rule_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE posting_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE posting_events FORCE ROW LEVEL SECURITY;
ALTER TABLE posting_journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE posting_journals FORCE ROW LEVEL SECURITY;
ALTER TABLE posting_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE posting_exceptions FORCE ROW LEVEL SECURITY;
ALTER TABLE payroll_postings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_postings FORCE ROW LEVEL SECURITY;
ALTER TABLE journal_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_drafts FORCE ROW LEVEL SECURITY;
ALTER TABLE period_close_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE period_close_requests FORCE ROW LEVEL SECURITY;

CREATE POLICY finance_posting_workers_tenant ON finance_posting_workers
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY posting_rule_versions_tenant ON posting_rule_versions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY posting_events_tenant ON posting_events
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY posting_journals_tenant ON posting_journals
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY posting_exceptions_tenant ON posting_exceptions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY payroll_postings_tenant ON payroll_postings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY journal_drafts_tenant ON journal_drafts
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY period_close_requests_tenant ON period_close_requests
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON finance_posting_workers, posting_rule_versions,
  posting_events, posting_journals, posting_exceptions, payroll_postings,
  journal_drafts, period_close_requests TO payroll_app;
GRANT UPDATE (status, decided_by, decided_at, step_up_checked)
  ON posting_rule_versions TO payroll_app;
GRANT UPDATE (status, resolved_at) ON posting_exceptions TO payroll_app;
GRANT UPDATE (status, decided_by, decided_at, journal_id)
  ON journal_drafts TO payroll_app;
GRANT UPDATE (status, decided_by, decided_at, step_up_checked,
  executed_at) ON period_close_requests TO payroll_app;
