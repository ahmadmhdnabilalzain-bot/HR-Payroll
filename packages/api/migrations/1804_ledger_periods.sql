-- Finance slice A1a (spec 3.3): period locks and lock exceptions.
--
-- A month with no row is open. A row is made when a month is first
-- soft-closed. `closed` is final. Reopening a soft-closed month, and
-- posting into a locked month, each need a lock exception: a reason,
-- an expiry, a requester, and a second person who signed it off with a
-- step-up session. The database holds the shape of that rule (a signed
-- off exception must exist, the second person is not the requester);
-- the expiry is the application clock's, checked by the service.

CREATE TABLE ledger_periods (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  year smallint NOT NULL CHECK (year BETWEEN 2000 AND 2200),
  month smallint NOT NULL CHECK (month BETWEEN 1 AND 12),
  status text NOT NULL CHECK (status IN ('open', 'soft-closed', 'closed')),
  changed_by uuid NOT NULL,
  changed_at timestamptz NOT NULL,
  reason text CHECK (reason IS NULL OR char_length(reason) BETWEEN 1 AND 500),
  PRIMARY KEY (company_id, entity_id, year, month),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id)
);

CREATE TABLE lock_exceptions (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  -- reopen: a soft-closed month goes back to open. post: one journal or
  -- reversal may land in a locked month.
  kind text NOT NULL CHECK (kind IN ('reopen', 'post')),
  period_year smallint NOT NULL CHECK (period_year BETWEEN 2000 AND 2200),
  period_month smallint NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  -- What it names: the journal or event (post), or the month (reopen).
  subject_ref text NOT NULL CHECK (subject_ref ~ '^[A-Za-z0-9._:-]{1,120}$'),
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 500),
  -- Required, no default (spec 3.3).
  expires_at timestamptz NOT NULL,
  requested_by uuid NOT NULL,
  requested_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'signed-off', 'declined', 'used')),
  decided_by uuid,
  decided_at timestamptz,
  step_up_checked boolean NOT NULL DEFAULT false,
  used_journal_id uuid,
  used_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  FOREIGN KEY (company_id, used_journal_id)
    REFERENCES journals (company_id, id),
  CHECK (expires_at > requested_at),
  CHECK ((status = 'requested') = (decided_by IS NULL)),
  CHECK (decided_by IS NULL OR decided_by <> requested_by),
  -- A signed-off exception always carries its step-up check.
  CHECK (status NOT IN ('signed-off', 'used') OR step_up_checked),
  CHECK ((status = 'used') = (used_at IS NOT NULL))
);
CREATE INDEX lock_exceptions_open ON lock_exceptions
  (company_id, entity_id, period_year, period_month)
  WHERE status = 'signed-off';

-- Status moves: open to soft-closed; soft-closed to closed, or back to
-- open with a signed-off reopen exception for that month and a reason.
CREATE FUNCTION ledger_periods_move() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status NOT IN ('open', 'soft-closed') THEN
      RAISE EXCEPTION 'a period starts open or soft-closed';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.status = 'closed' THEN
    RAISE EXCEPTION 'a closed period is final';
  END IF;
  IF NOT ((OLD.status = 'open' AND NEW.status = 'soft-closed')
    OR (OLD.status = 'soft-closed' AND NEW.status IN ('open', 'closed'))) THEN
    RAISE EXCEPTION 'a period cannot move from % to %', OLD.status,
      NEW.status;
  END IF;
  IF NEW.status = 'open' THEN
    IF NEW.reason IS NULL OR NOT EXISTS (
      SELECT 1 FROM lock_exceptions x
      WHERE x.company_id = NEW.company_id AND x.entity_id = NEW.entity_id
        AND x.kind = 'reopen' AND x.status = 'signed-off'
        AND x.period_year = NEW.year AND x.period_month = NEW.month) THEN
      RAISE EXCEPTION 'reopening needs a reason and a signed-off lock '
        'exception';
    END IF;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER ledger_periods_move
  BEFORE INSERT OR UPDATE ON ledger_periods
  FOR EACH ROW EXECUTE FUNCTION ledger_periods_move();

-- Exception moves: requested to signed-off or declined; signed-off to
-- used. Nothing moves out of declined or used.
CREATE FUNCTION lock_exceptions_move() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
BEGIN
  IF NOT ((OLD.status = 'requested'
      AND NEW.status IN ('signed-off', 'declined'))
    OR (OLD.status = 'signed-off' AND NEW.status = 'used')) THEN
    RAISE EXCEPTION 'a lock exception cannot move from % to %',
      OLD.status, NEW.status;
  END IF;
  IF NEW.status = 'used' AND NEW.kind = 'post'
    AND NEW.used_journal_id IS NULL THEN
    RAISE EXCEPTION 'a used post exception names its journal';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER lock_exceptions_move
  BEFORE UPDATE ON lock_exceptions
  FOR EACH ROW EXECUTE FUNCTION lock_exceptions_move();

-- A journal lands in a closed month only under ONE signed-off post
-- exception that names it and is marked used by it, in the same
-- transaction; in a soft-closed month, only as a manual entry or under
-- one. Checked at commit (the exception is marked used after the
-- journal exists). The exception must name this journal's source or the
-- journal it reverses, and must not have expired when the journal was
-- written. Who may post manually is the service's check.
CREATE FUNCTION journals_period_guard() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
DECLARE
  st text;
BEGIN
  SELECT status INTO st FROM ledger_periods
    WHERE company_id = NEW.company_id AND entity_id = NEW.entity_id
      AND year = NEW.period_year AND month = NEW.period_month;
  IF st IS NULL OR st = 'open' THEN
    RETURN NULL;
  END IF;
  IF st = 'soft-closed' AND NEW.origin = 'manual' THEN
    RETURN NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM lock_exceptions x
    WHERE x.company_id = NEW.company_id AND x.entity_id = NEW.entity_id
      AND x.kind = 'post' AND x.status = 'used'
      AND x.used_journal_id = NEW.id
      AND x.period_year = NEW.period_year
      AND x.period_month = NEW.period_month
      AND x.expires_at > NEW.created_at
      AND (x.subject_ref = NEW.source_type || ':' || NEW.source_id
        OR x.subject_ref = NEW.reverses_id::text)) THEN
    RETURN NULL;
  END IF;
  RAISE EXCEPTION 'the period % % is % for this posting', NEW.period_year,
    NEW.period_month, st;
END
$$;
CREATE CONSTRAINT TRIGGER journals_period_guard
  AFTER INSERT ON journals
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION journals_period_guard();

DO $$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['ledger_periods_move()',
    'lock_exceptions_move()', 'journals_period_guard()'] LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = pg_catalog, %I',
      f, current_schema());
  END LOOP;
END
$$;

ALTER TABLE ledger_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_periods FORCE ROW LEVEL SECURITY;
ALTER TABLE lock_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE lock_exceptions FORCE ROW LEVEL SECURITY;
CREATE POLICY ledger_periods_tenant ON ledger_periods
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY lock_exceptions_tenant ON lock_exceptions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON ledger_periods, lock_exceptions TO payroll_app;
GRANT UPDATE (status, changed_by, changed_at, reason)
  ON ledger_periods TO payroll_app;
GRANT UPDATE (status, decided_by, decided_at, step_up_checked,
  used_journal_id, used_at) ON lock_exceptions TO payroll_app;
