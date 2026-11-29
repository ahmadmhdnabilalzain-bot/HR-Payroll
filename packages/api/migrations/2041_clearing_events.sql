-- The pay file's two clearing steps are posting events like the rest
-- (LEDGER 24bq): the file marked paid (2110 to 1090) and the statement
-- match (1090 to the mode's cash side). Rows already stored keep their
-- value; only the lists of allowed events widen.
ALTER TABLE posting_rule_versions
  DROP CONSTRAINT posting_rule_versions_event_check;
ALTER TABLE posting_rule_versions
  ADD CONSTRAINT posting_rule_versions_event_check CHECK (event IN (
    'pay-run', 'pay-run-correction', 'final-settlement', 'bill',
    'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual',
    'salary-file-release', 'statement-match'));
ALTER TABLE posting_events DROP CONSTRAINT posting_events_event_check;
ALTER TABLE posting_events ADD CONSTRAINT posting_events_event_check
  CHECK (event IN ('pay-run', 'pay-run-correction', 'final-settlement',
    'bill', 'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual',
    'salary-file-release', 'statement-match'));

-- The two clearing rules ship with the product too, version 1 from the
-- epoch date: the guard names them beside the two it already knew.
CREATE OR REPLACE FUNCTION posting_starts() RETURNS trigger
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
      OR NEW.rule_id NOT IN ('pay-run', 'final-settlement',
        'salary-file-release', 'statement-match')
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
