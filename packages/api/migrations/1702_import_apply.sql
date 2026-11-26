-- Plan 17 Task 3: import commit and rollback by batch. DDL only: the
-- new columns are nullable and no existing row is changed.

ALTER TABLE employees ADD COLUMN import_batch_id uuid;
ALTER TABLE attendance ADD COLUMN import_batch_id uuid;
ALTER TABLE leave_adjustments ADD COLUMN import_batch_id uuid;

-- One row per applied (or skipped) file row and entity. `before_enc`
-- holds the prior values of an update, encrypted (AAD
-- "<companyId>:import_rows:before:<batchId>:<row>:<entityType>");
-- `after_version` is the entity's version after the batch.
CREATE TABLE import_rows (
  company_id uuid NOT NULL REFERENCES companies (id),
  batch_id uuid NOT NULL,
  row integer NOT NULL,
  entity_type text NOT NULL CHECK (entity_type IN ('employee', 'salary',
    'bank', 'leave-adjustment', 'attendance')),
  entity_id uuid,
  action text NOT NULL CHECK (action IN ('create', 'update', 'skip')),
  after_version text,
  before_enc text,
  PRIMARY KEY (batch_id, row, entity_type),
  FOREIGN KEY (company_id, batch_id)
    REFERENCES import_batches (company_id, id)
);

ALTER TABLE import_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_rows FORCE ROW LEVEL SECURITY;
CREATE POLICY import_rows_tenant ON import_rows
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT, UPDATE ON import_rows TO payroll_app;

-- The one narrow delete (Ruling 10): removes the attendance records and
-- employees a committed batch created, for the current tenant only.
-- payroll_app keeps no DELETE grant. As the (RLS-forced) owner it also
-- sees only the current tenant's rows.
CREATE FUNCTION import_undo_created(p_batch uuid)
  RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path FROM CURRENT
  AS $$
  DECLARE
    c uuid := app_company_id();
    a integer;
    e integer;
  BEGIN
    IF c IS NULL THEN
      RAISE EXCEPTION 'IMPORT_UNDO: no tenant set';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM import_batches
        WHERE id = p_batch AND company_id = c AND status = 'committed') THEN
      RAISE EXCEPTION 'IMPORT_UNDO: batch is not committed here';
    END IF;
    DELETE FROM attendance WHERE company_id = c
      AND import_batch_id = p_batch;
    GET DIAGNOSTICS a = ROW_COUNT;
    DELETE FROM employees WHERE company_id = c
      AND import_batch_id = p_batch;
    GET DIAGNOSTICS e = ROW_COUNT;
    RETURN a + e;
  END
  $$;
REVOKE ALL ON FUNCTION import_undo_created(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION import_undo_created(uuid) TO payroll_app;
