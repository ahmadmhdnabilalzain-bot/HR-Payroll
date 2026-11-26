-- Plan 11 Task 7: corrections are separate pay runs of kind
-- 'correction' (Ruling 18). The one-live-run index now covers regular
-- runs only. A corrected payslip points at the payslip that replaced
-- it (write once). The approval spine gains the correction subject,
-- which has no claimant employee.

ALTER TABLE pay_runs ADD COLUMN kind text NOT NULL DEFAULT 'regular'
  CHECK (kind IN ('regular', 'correction'));
ALTER TABLE pay_runs ADD COLUMN corrects_run_id uuid;
ALTER TABLE pay_runs ADD CONSTRAINT pay_runs_correction_target
  CHECK ((kind = 'correction') = (corrects_run_id IS NOT NULL));

DROP INDEX pay_runs_one_per_period;
CREATE UNIQUE INDEX pay_runs_one_per_period
  ON pay_runs (company_id, year, month)
  WHERE status <> 'void' AND kind = 'regular';

ALTER TABLE payslips ADD COLUMN superseded_by uuid;

CREATE FUNCTION payslips_supersede_once() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF OLD.superseded_by IS NOT NULL
    OR NEW.superseded_by IS NULL
    OR NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.pay_run_id <> OLD.pay_run_id
    OR NEW.employee_id <> OLD.employee_id
    OR NEW.body_enc <> OLD.body_enc OR NEW.created_at <> OLD.created_at
  THEN
    RAISE EXCEPTION 'a payslip changes only to name its replacement, once';
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER payslips_supersede_once
  BEFORE UPDATE ON payslips
  FOR EACH ROW EXECUTE FUNCTION payslips_supersede_once();

GRANT UPDATE (superseded_by) ON payslips TO payroll_app;

ALTER TABLE approval_chains DROP CONSTRAINT approval_chains_subject_type_check;
ALTER TABLE approval_chains ADD CONSTRAINT approval_chains_subject_type_check
  CHECK (subject_type IN ('expense-claim', 'pay-run-correction'));
ALTER TABLE approval_requests
  DROP CONSTRAINT approval_requests_subject_type_check;
ALTER TABLE approval_requests
  ADD CONSTRAINT approval_requests_subject_type_check
  CHECK (subject_type IN ('expense-claim', 'pay-run-correction'));
ALTER TABLE approval_requests ALTER COLUMN claimant_employee_id
  DROP NOT NULL;

CREATE TABLE pay_run_corrections (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  original_run_id uuid NOT NULL,
  correction_run_id uuid NOT NULL,
  category text NOT NULL CHECK (category IN ('data-entry', 'late-input',
    'engine-error', 'other')),
  reason_enc text NOT NULL,
  employee_ids uuid[] NOT NULL,
  base_payslip_ids uuid[] NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'approved',
    'rejected', 'cancelled')),
  approval_id uuid,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  closed_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, original_run_id)
    REFERENCES pay_runs (company_id, id),
  FOREIGN KEY (company_id, correction_run_id)
    REFERENCES pay_runs (company_id, id)
);
CREATE UNIQUE INDEX pay_run_corrections_one_open
  ON pay_run_corrections (original_run_id) WHERE status = 'pending';

ALTER TABLE pay_run_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_run_corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY pay_run_corrections_tenant ON pay_run_corrections
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON pay_run_corrections TO payroll_app;
