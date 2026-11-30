-- The expense claim posting events (LEDGER 24bn, the API spec note):
-- a claim signed off (`expense-claim`), its void (`expense-claim-void`,
-- a reversal and no rule) and its repayment through the pay file
-- (`expense-paid`). Rows already stored keep their value; only the two
-- lists of allowed events widen. The engine list, the contract's rule
-- list and these two constraints move together (a test holds them).
ALTER TABLE posting_rule_versions
  DROP CONSTRAINT posting_rule_versions_event_check;
ALTER TABLE posting_rule_versions
  ADD CONSTRAINT posting_rule_versions_event_check CHECK (event IN (
    'pay-run', 'pay-run-correction', 'final-settlement', 'bill',
    'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual',
    'salary-file-release', 'statement-match', 'expense-claim',
    'expense-claim-void', 'expense-paid', 'staff-origination',
    'other-payment', 'other-payment-release'));
ALTER TABLE posting_events DROP CONSTRAINT posting_events_event_check;
ALTER TABLE posting_events ADD CONSTRAINT posting_events_event_check
  CHECK (event IN ('pay-run', 'pay-run-correction', 'final-settlement',
    'bill', 'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual',
    'salary-file-release', 'statement-match', 'expense-claim',
    'expense-claim-void', 'expense-paid', 'staff-origination',
    'other-payment', 'other-payment-release'));

-- The two claim rules ship with the product (version 1, from the epoch
-- date), like the pay and clearing rules: the guard names them too.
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
        'salary-file-release', 'statement-match', 'expense-claim',
        'expense-paid', 'staff-origination', 'other-payment',
        'other-payment-release')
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
