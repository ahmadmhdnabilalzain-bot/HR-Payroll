-- Finance slices B and E both widen the posting event lists. 1809 added
-- the bill events, then 1850 set the list again without them, so this
-- file states the union once: pay, bill and accrual events. Rows already
-- stored keep their value; no data changes.
ALTER TABLE posting_rule_versions
  DROP CONSTRAINT posting_rule_versions_event_check;
ALTER TABLE posting_rule_versions
  ADD CONSTRAINT posting_rule_versions_event_check CHECK (event IN (
    'pay-run', 'pay-run-correction', 'final-settlement', 'bill',
    'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual'));
ALTER TABLE posting_events DROP CONSTRAINT posting_events_event_check;
ALTER TABLE posting_events ADD CONSTRAINT posting_events_event_check
  CHECK (event IN ('pay-run', 'pay-run-correction', 'final-settlement',
    'bill', 'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual'));
