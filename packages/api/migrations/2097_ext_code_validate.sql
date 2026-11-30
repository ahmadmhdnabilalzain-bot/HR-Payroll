-- Tries to validate the two ext_code guards that migration 2020 added
-- NOT VALID, so they also cover rows stored before it. A deploy must
-- never stop on old data: if a stored row breaks a guard, this raises
-- a WARNING naming the table and leaves that constraint NOT VALID. No
-- row is changed or deleted; new and changed rows stay checked either
-- way. To finish by hand, fix the rows the warning names, then run
-- ALTER TABLE <table> VALIDATE CONSTRAINT <constraint>.
DO $$
BEGIN
  BEGIN
    ALTER TABLE ledger_ext_map
      VALIDATE CONSTRAINT ledger_ext_map_ext_code_safe;
  EXCEPTION WHEN check_violation THEN
    RAISE WARNING 'ledger_ext_map: old rows break the ext_code guard';
  END;
  BEGIN
    ALTER TABLE gl_batch_lines
      VALIDATE CONSTRAINT gl_batch_lines_ext_code_safe;
  EXCEPTION WHEN check_violation THEN
    RAISE WARNING 'gl_batch_lines: old rows break the ext_code guard';
  END;
END
$$;
