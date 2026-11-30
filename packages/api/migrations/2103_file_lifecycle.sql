-- The pay file's life and the origination of what staff owe (LEDGER 24bf
-- spec 10.1, 24bg audit).
--
-- 1. A new posting event, `staff-origination`: a loan paid out, a
--    salary advance paid out or a fine or damage charge booked debits
--    1110 or 1130 and credits the mode's cash side. The event lists
--    widen (rows already stored keep their value) and the built-in rule
--    guard names the new shipped rule beside the four it knew (2041).
--    Whoever merges another migration that widens these two lists or
--    this guard must carry every event and rule id of both.
-- 2. The file lifecycle: one row per step of a run's pay file, insert
--    only (no recall, no edit): issued, results (the per-person paid or
--    returned list, sealed), reconciled (the statement match signed
--    off) and closed. The primary key is the rule "one of each per
--    run" and also what stops two requests racing. A second issue
--    attempt is kept in `file_issue_refusals` so the refusal is on
--    record as well as in the audit trail.

ALTER TABLE posting_rule_versions
  DROP CONSTRAINT posting_rule_versions_event_check;
ALTER TABLE posting_rule_versions
  ADD CONSTRAINT posting_rule_versions_event_check CHECK (event IN (
    'pay-run', 'pay-run-correction', 'final-settlement', 'bill',
    'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual',
    'salary-file-release', 'statement-match', 'staff-origination',
    'other-payment', 'other-payment-release'));
ALTER TABLE posting_events DROP CONSTRAINT posting_events_event_check;
ALTER TABLE posting_events ADD CONSTRAINT posting_events_event_check
  CHECK (event IN ('pay-run', 'pay-run-correction', 'final-settlement',
    'bill', 'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual',
    'salary-file-release', 'statement-match', 'staff-origination',
    'other-payment', 'other-payment-release'));

-- A loan, advance or charge has one maker and no second signer: its
-- record is the source. The two-people rule of the outbox stays for
-- every other event; this one may carry the maker as both.
DO $$
DECLARE
  c text;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint
    WHERE conrelid = 'posting_events'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%prepared_by <> signed_off_by%'
  LOOP
    EXECUTE format('ALTER TABLE posting_events DROP CONSTRAINT %I', c);
  END LOOP;
END
$$;
ALTER TABLE posting_events ADD CONSTRAINT posting_events_two_people
  CHECK (prepared_by <> signed_off_by OR event = 'staff-origination');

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
        'salary-file-release', 'statement-match', 'staff-origination',
    'other-payment', 'other-payment-release')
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

CREATE TABLE file_life_steps (
  company_id uuid NOT NULL REFERENCES companies (id),
  pay_run_id uuid NOT NULL,
  step text NOT NULL CHECK (step IN ('issued', 'results', 'reconciled',
    'closed')),
  -- The stored file the step is about (the run's current file).
  file_id uuid NOT NULL REFERENCES sif_files (id),
  done_by uuid NOT NULL,
  done_at timestamptz NOT NULL,
  -- results: the per-line list as sealed JSON (a line number, its
  -- amount, paid or returned and the reason as the institution said
  -- it); never read except by owner and HR through the route.
  details_enc text,
  paid_count integer CHECK (paid_count >= 0),
  returned_count integer CHECK (returned_count >= 0),
  paid_fils bigint CHECK (paid_fils >= 0),
  returned_fils bigint CHECK (returned_fils >= 0),
  -- reconciled: the statement's debit, which equals the paid total.
  statement_fils bigint CHECK (statement_fils >= 1),
  PRIMARY KEY (company_id, pay_run_id, step),
  FOREIGN KEY (company_id, pay_run_id) REFERENCES pay_runs (company_id, id),
  CONSTRAINT file_life_results_shape CHECK ((step = 'results') = (
    details_enc IS NOT NULL AND paid_count IS NOT NULL
    AND returned_count IS NOT NULL AND paid_fils IS NOT NULL
    AND returned_fils IS NOT NULL)),
  CONSTRAINT file_life_reconciled_shape CHECK (
    (step = 'reconciled') = (statement_fils IS NOT NULL))
);

CREATE TABLE file_issue_refusals (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  pay_run_id uuid NOT NULL,
  first_file_id uuid NOT NULL REFERENCES sif_files (id),
  attempted_by uuid NOT NULL,
  attempted_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, pay_run_id) REFERENCES pay_runs (company_id, id)
);

ALTER TABLE file_life_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_life_steps FORCE ROW LEVEL SECURITY;
ALTER TABLE file_issue_refusals ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_issue_refusals FORCE ROW LEVEL SECURITY;

CREATE POLICY file_life_steps_tenant ON file_life_steps
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY file_issue_refusals_tenant ON file_issue_refusals
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON file_life_steps, file_issue_refusals
  TO payroll_app;
