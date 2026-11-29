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
