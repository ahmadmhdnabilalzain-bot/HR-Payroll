-- Richer approval chains (the approvalflow engine). Everything here is
-- opt in: with no policy row, or a policy row that says off, the
-- amount tier chains of migration 601 run exactly as before.
--
-- 1. The company policy "richer approval chains", versioned and insert
--    only: the highest version is the setting. No row means off.
-- 2. One stored rule set per subject type, versioned and insert only.
--    The rule set is JSON the engine checks before it is saved (rules
--    with a condition expression, levels, a fallback chain, bulk
--    limits); money in it is whole fils as digits.
-- 3. Delegations (leave cover): the person to cover, the days, and
--    optionally the subject types. Revoking sets revoked_at.

CREATE TABLE approval_flow_policy_versions (
  company_id uuid NOT NULL REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  richer_chains boolean NOT NULL,
  set_by uuid NOT NULL REFERENCES users (id),
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, version)
);

CREATE TABLE approval_flow_rule_sets (
  company_id uuid NOT NULL REFERENCES companies (id),
  subject_type text NOT NULL
    CHECK (subject_type ~ '^[a-z][a-z0-9-]{1,39}$'),
  version integer NOT NULL CHECK (version >= 1),
  rule_set jsonb NOT NULL,
  set_by uuid NOT NULL REFERENCES users (id),
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, subject_type, version)
);

CREATE TABLE approval_delegations (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  from_user_id uuid NOT NULL REFERENCES users (id),
  to_user_id uuid NOT NULL REFERENCES users (id),
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  -- Empty means every subject type.
  subject_types text[] NOT NULL DEFAULT '{}',
  revoked_at timestamptz,
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  CHECK (ends_on >= starts_on),
  CHECK (from_user_id <> to_user_id)
);

CREATE INDEX approval_delegations_active
  ON approval_delegations (company_id, to_user_id, ends_on);

ALTER TABLE approval_flow_policy_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_flow_policy_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE approval_flow_rule_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_flow_rule_sets FORCE ROW LEVEL SECURITY;
ALTER TABLE approval_delegations ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_delegations FORCE ROW LEVEL SECURITY;

CREATE POLICY approval_flow_policy_versions_tenant
  ON approval_flow_policy_versions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY approval_flow_rule_sets_tenant ON approval_flow_rule_sets
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY approval_delegations_tenant ON approval_delegations
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON approval_flow_policy_versions,
  approval_flow_rule_sets TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON approval_delegations TO payroll_app;
