-- Finance slice A1a (spec 3.11): finance permissions are grants, not
-- roles. A grant is per user and per entity, expires, and is made by two
-- people: one proposes, a second (who is not the grantee) signs off with
-- a step-up session. `finance_actions` is the log of who prepared,
-- requested, signed off, posted or closed what; its trigger refuses a
-- person who signs off their own work, so a bypass shows.

CREATE TABLE finance_grants (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  user_id uuid NOT NULL,
  -- The nine names (contract FINANCE_GRANTS; a test pins the list).
  grant_name text NOT NULL CHECK (grant_name IN ('prepare', 'approve',
    'post', 'release', 'close-period', 'manage-coa', 'manage-rules',
    'view-pay-cost', 'audit-read')),
  status text NOT NULL DEFAULT 'proposed'
    CHECK (status IN ('proposed', 'active', 'declined', 'revoked')),
  -- Required, no default: a grant always ends.
  expires_at timestamptz NOT NULL,
  proposed_by uuid NOT NULL,
  proposed_at timestamptz NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  step_up_checked boolean NOT NULL DEFAULT false,
  revoked_by uuid,
  revoked_at timestamptz,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  FOREIGN KEY (company_id, user_id)
    REFERENCES memberships (company_id, user_id),
  CHECK (expires_at > proposed_at),
  -- The granter is not the grantee; the second person is neither.
  CHECK (proposed_by <> user_id),
  CHECK (decided_by IS NULL
    OR (decided_by <> proposed_by AND decided_by <> user_id)),
  CHECK (status <> 'active' OR (decided_by IS NOT NULL AND step_up_checked)),
  CHECK ((status = 'revoked') = (revoked_by IS NOT NULL))
);
-- One live grant (waiting or active) per user, entity and name.
CREATE UNIQUE INDEX finance_grants_live ON finance_grants
  (company_id, entity_id, user_id, grant_name)
  WHERE status IN ('proposed', 'active');
CREATE INDEX finance_grants_holder ON finance_grants
  (company_id, grant_name, entity_id) WHERE status = 'active';

CREATE FUNCTION finance_grants_move() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
BEGIN
  IF NEW.company_id <> OLD.company_id OR NEW.entity_id <> OLD.entity_id
    OR NEW.user_id <> OLD.user_id OR NEW.grant_name <> OLD.grant_name
    OR NEW.expires_at <> OLD.expires_at
    OR NEW.proposed_by <> OLD.proposed_by THEN
    RAISE EXCEPTION 'a grant keeps its user, entity, name and expiry: '
      'propose a new one';
  END IF;
  IF NOT ((OLD.status = 'proposed'
      AND NEW.status IN ('active', 'declined', 'revoked'))
    OR (OLD.status = 'active' AND NEW.status = 'revoked')) THEN
    RAISE EXCEPTION 'a grant cannot move from % to %', OLD.status,
      NEW.status;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER finance_grants_move
  BEFORE UPDATE ON finance_grants
  FOR EACH ROW EXECUTE FUNCTION finance_grants_move();

CREATE TABLE finance_actions (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  subject_type text NOT NULL CHECK (subject_type ~ '^[a-z][a-z0-9-]{1,39}$'),
  subject_id text NOT NULL CHECK (subject_id ~ '^[A-Za-z0-9._:-]{1,120}$'),
  action text NOT NULL CHECK (action IN ('prepare', 'request', 'sign-off',
    'decline', 'post', 'close', 'revoke')),
  user_id uuid NOT NULL,
  -- What was prepared or signed off, so a sign-off binds to its content.
  content_hash text CHECK (content_hash IS NULL
    OR content_hash ~ '^[0-9a-f]{64}$'),
  at timestamptz NOT NULL,
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id)
);
CREATE INDEX finance_actions_subject ON finance_actions
  (company_id, subject_type, subject_id);
-- A prepared journal is posted once.
CREATE UNIQUE INDEX finance_actions_one_post ON finance_actions
  (company_id, subject_type, subject_id) WHERE action = 'post';

-- Segregation of duties, in the database: nobody signs off what they
-- prepared or requested, nobody prepares what they signed off, and a
-- sign-off needs a matching earlier prepare or request.
CREATE FUNCTION finance_actions_sod() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
BEGIN
  IF NEW.action = 'sign-off' THEN
    IF EXISTS (SELECT 1 FROM finance_actions p
      WHERE p.company_id = NEW.company_id
        AND p.subject_type = NEW.subject_type
        AND p.subject_id = NEW.subject_id
        AND p.action IN ('prepare', 'request')
        AND p.user_id = NEW.user_id) THEN
      RAISE EXCEPTION 'you prepared this, so you cannot sign it off';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM finance_actions p
      WHERE p.company_id = NEW.company_id
        AND p.subject_type = NEW.subject_type
        AND p.subject_id = NEW.subject_id
        AND p.action IN ('prepare', 'request')
        AND p.content_hash IS NOT DISTINCT FROM NEW.content_hash) THEN
      RAISE EXCEPTION 'nothing prepared matches what is being signed off';
    END IF;
  ELSIF NEW.action IN ('prepare', 'request') AND EXISTS (
    SELECT 1 FROM finance_actions s
    WHERE s.company_id = NEW.company_id
      AND s.subject_type = NEW.subject_type
      AND s.subject_id = NEW.subject_id
      AND s.action = 'sign-off' AND s.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'you signed this off, so you cannot prepare it';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER finance_actions_sod
  BEFORE INSERT ON finance_actions
  FOR EACH ROW EXECUTE FUNCTION finance_actions_sod();
CREATE TRIGGER finance_actions_append_only
  BEFORE UPDATE OR DELETE ON finance_actions
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER finance_actions_no_truncate
  BEFORE TRUNCATE ON finance_actions
  FOR EACH STATEMENT EXECUTE FUNCTION ledger_append_only();

DO $$
BEGIN
  EXECUTE format('ALTER FUNCTION finance_actions_sod() SET search_path = '
    'pg_catalog, %I', current_schema());
  ALTER FUNCTION finance_grants_move() SET search_path = pg_catalog;
END
$$;

ALTER TABLE finance_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance_grants FORCE ROW LEVEL SECURITY;
ALTER TABLE finance_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance_actions FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_grants_tenant ON finance_grants
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY finance_actions_tenant ON finance_actions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON finance_grants, finance_actions TO payroll_app;
GRANT UPDATE (status, decided_by, decided_at, step_up_checked,
  revoked_by, revoked_at) ON finance_grants TO payroll_app;
