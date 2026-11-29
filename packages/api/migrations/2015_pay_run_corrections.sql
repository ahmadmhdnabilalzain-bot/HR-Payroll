-- Bank detail corrections and re-issued files (LEDGER 24ac).
--
-- An approved pay run is frozen: its snapshot and its approval never
-- change. A payee whose approved bank detail is missing or fails the
-- IBAN check strands the run (no file can be made), so a correction is
-- its own record: asked for by one person and signed off by a different
-- owner, and it changes the next file, never the run.
--
-- A run may now have a chain of files: a new file replaces the current
-- one when the route kind changes or a correction is signed off. The
-- older file stays as it was (insert-only) and is no longer given out.

-- The count of payees whose account failed the check when the run was
-- made. A draft cannot change without its hash changing, so this stays
-- true until sign-off; sign-off counts again from the stored snapshot.
ALTER TABLE pay_runs
  ADD COLUMN invalid_iban_count integer NOT NULL DEFAULT 0
    CHECK (invalid_iban_count >= 0);

-- A file chain: one root per run, each file replaced at most once, and
-- a replacement belongs to the same run as the file it replaces.
ALTER TABLE sif_files DROP CONSTRAINT sif_files_company_id_pay_run_id_key;
ALTER TABLE sif_files
  ADD COLUMN supersedes uuid,
  ADD COLUMN supersede_reason text
    CHECK (supersede_reason IN ('route-changed', 'account-corrected')),
  ADD COLUMN supersedes_downloaded boolean,
  ADD COLUMN corrections_applied integer NOT NULL DEFAULT 0
    CHECK (corrections_applied >= 0),
  ADD CONSTRAINT sif_files_run_id_key
    UNIQUE (company_id, pay_run_id, id),
  ADD CONSTRAINT sif_files_supersedes_fk
    FOREIGN KEY (company_id, pay_run_id, supersedes)
    REFERENCES sif_files (company_id, pay_run_id, id),
  ADD CONSTRAINT sif_files_supersede_shape CHECK (
    (supersedes IS NULL) = (supersede_reason IS NULL) AND
    (supersedes IS NULL) = (supersedes_downloaded IS NULL));
CREATE UNIQUE INDEX sif_files_one_root
  ON sif_files (company_id, pay_run_id) WHERE supersedes IS NULL;
CREATE UNIQUE INDEX sif_files_replaced_once
  ON sif_files (company_id, supersedes) WHERE supersedes IS NOT NULL;

CREATE TABLE pay_run_corrections (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  pay_run_id uuid NOT NULL,
  status text NOT NULL
    CHECK (status IN ('requested', 'signed-off', 'declined')),
  requested_by uuid NOT NULL,
  requested_at timestamptz NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  -- Sealed with the company key: { employeeId: { routingCode, iban } }.
  details_enc text NOT NULL,
  -- Who last wrote each corrected account, from the audit trail: that
  -- person may neither ask for the correction nor sign it off.
  written_by jsonb NOT NULL DEFAULT '{}',
  employee_count integer NOT NULL CHECK (employee_count > 0),
  still_blocked integer NOT NULL CHECK (still_blocked >= 0),
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, pay_run_id) REFERENCES pay_runs (company_id, id),
  -- Open means undecided; a decision names who and when.
  CONSTRAINT pay_run_corrections_decided CHECK (
    (status = 'requested') = (decided_by IS NULL) AND
    (status = 'requested') = (decided_at IS NULL)),
  -- Separation of duties at the database, whatever the caller does.
  CONSTRAINT pay_run_corrections_sod CHECK (
    status <> 'signed-off' OR decided_by <> requested_by)
);
-- One open correction per run.
CREATE UNIQUE INDEX pay_run_corrections_one_open
  ON pay_run_corrections (company_id, pay_run_id)
  WHERE status = 'requested';

-- A decided correction is frozen; the sealed details never change.
CREATE FUNCTION pay_run_corrections_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF OLD.status <> 'requested' THEN
    RAISE EXCEPTION 'correction % is %, not open', OLD.id, OLD.status;
  END IF;
  IF NEW.details_enc <> OLD.details_enc OR NEW.pay_run_id <> OLD.pay_run_id
     OR NEW.requested_by <> OLD.requested_by THEN
    RAISE EXCEPTION 'a correction keeps its run, requester and details';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER pay_run_corrections_guard
  BEFORE UPDATE ON pay_run_corrections
  FOR EACH ROW EXECUTE FUNCTION pay_run_corrections_guard();

ALTER TABLE pay_run_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_run_corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY pay_run_corrections_tenant ON pay_run_corrections
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT ON pay_run_corrections TO payroll_app;
GRANT UPDATE (status, decided_by, decided_at)
  ON pay_run_corrections TO payroll_app;
