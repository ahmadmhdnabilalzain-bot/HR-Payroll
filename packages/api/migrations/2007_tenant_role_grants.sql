-- Tenant configuration, step 7 of 10. The roles of a tenant and what
-- each may do come from its configuration (`access.roles`), not from a
-- fixed list. The real backend allowed four roles (owner, hr, manager,
-- employee); the demo has five (hr, gm, it, manager, employee). The
-- fixed CHECK on memberships and invites goes, and a role name is now a
-- lower case identifier; which names exist is decided by the tenant's
-- role grants and enforced by the application, not by a column list.
-- Open question Q5 of the spec: confirm the role names with the owner.

CREATE TABLE tenant_role_grants (
  company_id uuid NOT NULL REFERENCES companies (id),
  role_id text NOT NULL CHECK (role_id ~ '^[a-z][a-z0-9_]{0,31}$'),
  label text NOT NULL,
  grants text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, role_id)
);

ALTER TABLE tenant_role_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_role_grants FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_role_grants_tenant ON tenant_role_grants
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON tenant_role_grants TO payroll_app;

ALTER TABLE memberships DROP CONSTRAINT memberships_role_check;
ALTER TABLE memberships ADD CONSTRAINT memberships_role_check
  CHECK (role ~ '^[a-z][a-z0-9_]{0,31}$');
ALTER TABLE invites DROP CONSTRAINT invites_role_check;
ALTER TABLE invites ADD CONSTRAINT invites_role_check
  CHECK (role ~ '^[a-z][a-z0-9_]{0,31}$');
