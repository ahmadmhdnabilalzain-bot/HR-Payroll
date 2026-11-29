-- Finance slice A1b (security review of 1804 and 1805): a row starts in
-- its first state. The move triggers in 1804 and 1805 guard UPDATEs
-- only, so a raw INSERT of an already signed-off lock exception or an
-- already active grant skipped the second person and the step-up.
-- These triggers force the initial state for every role.

CREATE FUNCTION lock_exceptions_start() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF NEW.status <> 'requested' OR NEW.decided_by IS NOT NULL
    OR NEW.decided_at IS NOT NULL OR NEW.step_up_checked
    OR NEW.used_journal_id IS NOT NULL OR NEW.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'a lock exception starts as requested, undecided and '
      'unused';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER lock_exceptions_start
  BEFORE INSERT ON lock_exceptions
  FOR EACH ROW EXECUTE FUNCTION lock_exceptions_start();

CREATE FUNCTION finance_grants_start() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF NEW.status <> 'proposed' OR NEW.decided_by IS NOT NULL
    OR NEW.decided_at IS NOT NULL OR NEW.step_up_checked
    OR NEW.revoked_by IS NOT NULL OR NEW.revoked_at IS NOT NULL THEN
    RAISE EXCEPTION 'a finance grant starts as proposed and undecided';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER finance_grants_start
  BEFORE INSERT ON finance_grants
  FOR EACH ROW EXECUTE FUNCTION finance_grants_start();
