-- Other payments (LEDGER 24ba, spec section 10a): anything paid that is
-- not the month's payroll. NOT A PAYROLL: no row in pay_runs, nothing in
-- runTotals, the pay file or the run's journal. It has its own sign-off
-- chain setting (versioned, insert-only), its own signatures, its own
-- payment record (the institution's reference) and its own statement
-- check. The amount is sealed like a payslip body; the foreign currency,
-- when there is one, keeps the original amount (sealed with the amount),
-- the rate and the currency, and the fils in the company's currency.

CREATE TABLE other_payment_chain_versions (
  company_id uuid NOT NULL REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  -- [{ "who": "hr" | "finance" | "owner", "mfaStepUp": boolean }, ...]
  steps jsonb NOT NULL CHECK (jsonb_typeof(steps) = 'array'
    AND jsonb_array_length(steps) BETWEEN 2 AND 5),
  set_by uuid NOT NULL,
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, version)
);

CREATE TABLE other_payments (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  type text NOT NULL CHECK (type IN ('bonus', 'commission', 'settlement',
    'reimbursement', 'rectification')),
  employee_id uuid NOT NULL,
  -- Sealed JSON: the amount in fils, the original amount in minor units
  -- of its currency (foreign only) and the returned line's own amount.
  body_enc text NOT NULL,
  currency text NOT NULL DEFAULT 'AED' CHECK (currency ~ '^[A-Z]{3}$'),
  -- Foreign currency: AED per one unit, up to eight decimals.
  fx_rate text CHECK (fx_rate IS NULL
    OR fx_rate ~ '^[0-9]{1,6}(\.[0-9]{1,8})?$'),
  reason text NOT NULL CHECK (length(reason) BETWEEN 3 AND 300),
  linked_pay_run_id uuid,
  rect_kind text CHECK (rect_kind IN ('rejected-line', 'pay-error')),
  returned_line integer CHECK (returned_line BETWEEN 1 AND 99999),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft',
    'signed-off', 'paid', 'declined', 'void')),
  chain jsonb NOT NULL CHECK (jsonb_typeof(chain) = 'array'
    AND jsonb_array_length(chain) BETWEEN 2 AND 5),
  chain_version integer NOT NULL CHECK (chain_version >= 0),
  prepared_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  signed_off_by uuid,
  signed_off_at timestamptz,
  declined_by uuid,
  declined_at timestamptz,
  declined_reason text CHECK (declined_reason IS NULL
    OR length(declined_reason) BETWEEN 3 AND 300),
  voided_by uuid,
  voided_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id),
  FOREIGN KEY (company_id, linked_pay_run_id)
    REFERENCES pay_runs (company_id, id),
  -- A rectification names an approved run and a reason kind; nothing
  -- else carries them. A returned line is named only for that kind.
  CONSTRAINT other_payments_rect_shape CHECK (
    (type = 'rectification') = (linked_pay_run_id IS NOT NULL
      AND rect_kind IS NOT NULL)
    AND ((rect_kind = 'rejected-line') = (returned_line IS NOT NULL))
    AND (type = 'rectification' OR (linked_pay_run_id IS NULL
      AND rect_kind IS NULL AND returned_line IS NULL))),
  -- Foreign: a rate and a currency other than AED, or neither.
  CONSTRAINT other_payments_currency_shape CHECK (
    (currency = 'AED') = (fx_rate IS NULL)),
  CONSTRAINT other_payments_status_shape CHECK (
    ((status IN ('signed-off', 'paid')) = (signed_off_by IS NOT NULL
      AND signed_off_at IS NOT NULL))
    AND ((status = 'declined') = (declined_by IS NOT NULL
      AND declined_at IS NOT NULL AND declined_reason IS NOT NULL))
    AND ((status = 'void') = (voided_by IS NOT NULL
      AND voided_at IS NOT NULL)))
);

-- One live rectification for a returned line of a run.
CREATE UNIQUE INDEX other_payments_line_once
  ON other_payments (company_id, linked_pay_run_id, returned_line)
  WHERE returned_line IS NOT NULL AND status NOT IN ('declined', 'void');
CREATE INDEX other_payments_by_company
  ON other_payments (company_id, created_at DESC, id);

-- One row per signed step. Step 1 is the preparer, written when the
-- payment is made. Insert-only: a signature is never changed or removed.
CREATE TABLE other_payment_signoffs (
  company_id uuid NOT NULL REFERENCES companies (id),
  other_payment_id uuid NOT NULL,
  step integer NOT NULL CHECK (step BETWEEN 1 AND 5),
  signed_by uuid NOT NULL,
  signed_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, other_payment_id, step),
  -- A person signs one step of a payment, whatever the handler does.
  UNIQUE (company_id, other_payment_id, signed_by),
  FOREIGN KEY (company_id, other_payment_id)
    REFERENCES other_payments (company_id, id)
);

-- The payment record: a named person typed the institution's reference
-- once the payment was made. One per payment, ever. It records; it does
-- not move money.
CREATE TABLE other_payment_payments (
  company_id uuid NOT NULL REFERENCES companies (id),
  other_payment_id uuid NOT NULL,
  reference text NOT NULL CHECK (length(reference) BETWEEN 2 AND 80),
  paid_by uuid NOT NULL,
  paid_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, other_payment_id),
  FOREIGN KEY (company_id, other_payment_id)
    REFERENCES other_payments (company_id, id)
);

-- The statement check: a statement line matched to the payment. One per
-- payment. The amount is compared in the handler and never stored here.
CREATE TABLE other_payment_statement_matches (
  company_id uuid NOT NULL REFERENCES companies (id),
  other_payment_id uuid NOT NULL,
  statement_reference text NOT NULL
    CHECK (length(statement_reference) BETWEEN 2 AND 80),
  statement_date date NOT NULL,
  matched_by uuid NOT NULL,
  matched_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, other_payment_id),
  FOREIGN KEY (company_id, other_payment_id)
    REFERENCES other_payments (company_id, id)
);

-- A signature goes only into a draft payment, in order, within the
-- chain. (The schema is per deployment and per test case, so the
-- tables are qualified with the trigger's own schema.)
CREATE FUNCTION other_payment_signoffs_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
DECLARE
  pay_status text;
  steps integer;
  signed integer;
BEGIN
  EXECUTE format(
    'SELECT status, jsonb_array_length(chain) FROM %I.other_payments
     WHERE company_id = $1 AND id = $2', TG_TABLE_SCHEMA)
    INTO pay_status, steps USING NEW.company_id, NEW.other_payment_id;
  IF pay_status IS DISTINCT FROM 'draft' THEN
    RAISE EXCEPTION 'signatures go only into a draft other payment';
  END IF;
  EXECUTE format(
    'SELECT count(*) FROM %I.other_payment_signoffs
     WHERE company_id = $1 AND other_payment_id = $2', TG_TABLE_SCHEMA)
    INTO signed USING NEW.company_id, NEW.other_payment_id;
  IF NEW.step <> signed + 1 OR NEW.step > steps THEN
    RAISE EXCEPTION 'step % is out of order (% signed, % steps)',
      NEW.step, signed, steps;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER other_payment_signoffs_guard
  BEFORE INSERT ON other_payment_signoffs
  FOR EACH ROW EXECUTE FUNCTION other_payment_signoffs_guard();

-- The moves of an Other payment, whatever the handler does:
--   draft -> signed-off (every step signed, by the last signer)
--   draft -> declined | void
--   signed-off -> paid (a payment record exists)
-- Nothing else moves, and the chain never changes.
CREATE FUNCTION other_payments_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
DECLARE
  signed integer;
  last_signer uuid;
  recorded integer;
BEGIN
  IF NEW.chain IS DISTINCT FROM OLD.chain
     OR NEW.chain_version IS DISTINCT FROM OLD.chain_version
     OR NEW.body_enc IS DISTINCT FROM OLD.body_enc
     OR NEW.type IS DISTINCT FROM OLD.type
     OR NEW.employee_id IS DISTINCT FROM OLD.employee_id THEN
    RAISE EXCEPTION 'other payment % does not change', OLD.id;
  END IF;
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;
  IF OLD.status = 'draft' AND NEW.status = 'signed-off' THEN
    EXECUTE format(
      'SELECT count(*), (max(signed_by::text) FILTER (WHERE step
         = jsonb_array_length($3)))::uuid FROM %I.other_payment_signoffs
       WHERE company_id = $1 AND other_payment_id = $2', TG_TABLE_SCHEMA)
      INTO signed, last_signer USING NEW.company_id, NEW.id, NEW.chain;
    IF signed <> jsonb_array_length(NEW.chain)
       OR last_signer IS DISTINCT FROM NEW.signed_off_by THEN
      RAISE EXCEPTION 'other payment % is not signed through its chain',
        NEW.id;
    END IF;
  ELSIF OLD.status = 'draft' AND NEW.status IN ('declined', 'void') THEN
    NULL;
  ELSIF OLD.status = 'signed-off' AND NEW.status = 'paid' THEN
    EXECUTE format(
      'SELECT count(*) FROM %I.other_payment_payments
       WHERE company_id = $1 AND other_payment_id = $2', TG_TABLE_SCHEMA)
      INTO recorded USING NEW.company_id, NEW.id;
    IF recorded <> 1 THEN
      RAISE EXCEPTION 'other payment % has no payment record', NEW.id;
    END IF;
  ELSE
    RAISE EXCEPTION 'other payment % cannot move from % to %', OLD.id,
      OLD.status, NEW.status;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER other_payments_guard
  BEFORE UPDATE ON other_payments
  FOR EACH ROW EXECUTE FUNCTION other_payments_guard();

-- A payment record goes only against a signed-off payment; a statement
-- match only against a paid one.
CREATE FUNCTION other_payment_after_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
DECLARE
  pay_status text;
BEGIN
  EXECUTE format(
    'SELECT status FROM %I.other_payments WHERE company_id = $1
     AND id = $2', TG_TABLE_SCHEMA)
    INTO pay_status USING NEW.company_id, NEW.other_payment_id;
  IF TG_TABLE_NAME = 'other_payment_payments'
     AND pay_status IS DISTINCT FROM 'signed-off' THEN
    RAISE EXCEPTION 'a payment is recorded only once it is signed off';
  END IF;
  IF TG_TABLE_NAME = 'other_payment_statement_matches'
     AND pay_status IS DISTINCT FROM 'paid' THEN
    RAISE EXCEPTION 'a statement line is matched only to a paid payment';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER other_payment_payments_guard
  BEFORE INSERT ON other_payment_payments
  FOR EACH ROW EXECUTE FUNCTION other_payment_after_guard();
CREATE TRIGGER other_payment_statement_matches_guard
  BEFORE INSERT ON other_payment_statement_matches
  FOR EACH ROW EXECUTE FUNCTION other_payment_after_guard();

ALTER TABLE other_payment_chain_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE other_payment_chain_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE other_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE other_payments FORCE ROW LEVEL SECURITY;
ALTER TABLE other_payment_signoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE other_payment_signoffs FORCE ROW LEVEL SECURITY;
ALTER TABLE other_payment_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE other_payment_payments FORCE ROW LEVEL SECURITY;
ALTER TABLE other_payment_statement_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE other_payment_statement_matches FORCE ROW LEVEL SECURITY;

CREATE POLICY other_payment_chain_versions_tenant
  ON other_payment_chain_versions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY other_payments_tenant ON other_payments
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY other_payment_signoffs_tenant ON other_payment_signoffs
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY other_payment_payments_tenant ON other_payment_payments
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY other_payment_statement_matches_tenant
  ON other_payment_statement_matches
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON other_payment_chain_versions,
  other_payment_signoffs, other_payment_payments,
  other_payment_statement_matches TO payroll_app;
GRANT SELECT, INSERT ON other_payments TO payroll_app;
GRANT UPDATE (status, signed_off_by, signed_off_at, declined_by,
  declined_at, declined_reason, voided_by, voided_at)
  ON other_payments TO payroll_app;

-- Its own posting events: the accrual on the final sign-off and the
-- release on payment (the statement match reuses the pay file's).
-- Rows already stored keep their value; only the lists widen.
ALTER TABLE posting_rule_versions
  DROP CONSTRAINT posting_rule_versions_event_check;
ALTER TABLE posting_rule_versions
  ADD CONSTRAINT posting_rule_versions_event_check CHECK (event IN (
    'pay-run', 'pay-run-correction', 'final-settlement', 'bill',
    'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual',
    'salary-file-release', 'statement-match', 'other-payment',
    'other-payment-release'));
ALTER TABLE posting_events DROP CONSTRAINT posting_events_event_check;
ALTER TABLE posting_events ADD CONSTRAINT posting_events_event_check
  CHECK (event IN ('pay-run', 'pay-run-correction', 'final-settlement',
    'bill', 'bill-credit-note', 'accrual-run', 'accrual-adjustment',
    'payroll-accrual', 'prepayment-release', 'expense-accrual',
    'salary-file-release', 'statement-match', 'other-payment',
    'other-payment-release'));

-- The two rules ship with the product, version 1 from the epoch date.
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
        'salary-file-release', 'statement-match', 'other-payment',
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
