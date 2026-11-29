-- Finance slice A0 (spec 3.11): the approval spine takes more than
-- one subject. A subject type is a shape, not a list, so a module adds
-- a type with no migration; the claimant is optional (a lock, a close
-- has none) and stays required for expense claims.
--
-- Re-runnable and correct whether or not Plan 11's 1104 ran first:
-- every CHECK on subject_type is dropped by definition, not by name,
-- and the final constraints get new names. A 1104 that arrives after
-- this file fails loudly at its DROP CONSTRAINT (the old name is
-- gone) instead of silently narrowing the list again: merge 1104
-- before 1800 is applied anywhere (spec 3.11, Appendix D1).

DO $$
DECLARE
  c record;
BEGIN
  FOR c IN
    SELECT conrelid::regclass AS tbl, conname
    FROM pg_constraint
    WHERE contype = 'c'
      AND conrelid IN ('approval_chains'::regclass,
        'approval_requests'::regclass)
      AND pg_get_constraintdef(oid) LIKE '%subject_type%'
      AND conname NOT IN ('approval_chains_subject_type_shape',
        'approval_requests_subject_type_shape')
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', c.tbl, c.conname);
  END LOOP;
END
$$;

ALTER TABLE approval_chains
  DROP CONSTRAINT IF EXISTS approval_chains_subject_type_shape;
ALTER TABLE approval_chains
  ADD CONSTRAINT approval_chains_subject_type_shape
  CHECK (subject_type ~ '^[a-z][a-z0-9-]{1,39}$');

ALTER TABLE approval_requests
  DROP CONSTRAINT IF EXISTS approval_requests_subject_type_shape;
ALTER TABLE approval_requests
  ADD CONSTRAINT approval_requests_subject_type_shape
  CHECK (subject_type ~ '^[a-z][a-z0-9-]{1,39}$');

ALTER TABLE approval_requests ALTER COLUMN claimant_employee_id
  DROP NOT NULL;

ALTER TABLE approval_requests
  DROP CONSTRAINT IF EXISTS approval_requests_claimant_required;
ALTER TABLE approval_requests
  ADD CONSTRAINT approval_requests_claimant_required
  CHECK (subject_type <> 'expense-claim'
    OR claimant_employee_id IS NOT NULL);
