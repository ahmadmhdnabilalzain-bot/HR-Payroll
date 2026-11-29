-- Tenant configuration, step 10 of 10: every company that exists now
-- gets one profile and version 1 of its configuration, so no company is
-- left without them. A company made before configuration packs has the
-- WPS settings the API already requires, so its profile is the SME one
-- (the route `required`); a pack applied through review can change it.
-- The four roles the old CHECK allowed become role grants.
--
-- 2011 and 2012 are reserved by the spec (module-flag and retention
-- follow-ups) and have no file.

-- The owner role has no BYPASSRLS and RLS is forced on these tables, so
-- the backfill would see no rows: lift FORCE for the data statements
-- only, and restore it below (the pattern of migration 905).
ALTER TABLE companies NO FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_profile NO FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_versions NO FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_current NO FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_role_grants NO FORCE ROW LEVEL SECURITY;

INSERT INTO tenant_profile (company_id, kind, sector, sub_profile,
    base_version, sector_version, created_at, updated_at)
  SELECT id, 'production', 'sme', NULL, '1', '1', created_at, created_at
  FROM companies;

-- Version ids are derived from the company id (slot 'c0'), so the
-- backfill is deterministic and needs no extension.
INSERT INTO tenant_config_versions (id, company_id, version, parent_id,
    digest, pack, applied_by, reviewed_by, created_at)
  SELECT ('c0' || substr(id::text, 3))::uuid, id, 1, NULL, 'backfill',
    '{}'::jsonb, NULL, NULL, created_at
  FROM companies;

INSERT INTO tenant_config_current (company_id, version_id, updated_at)
  SELECT id, ('c0' || substr(id::text, 3))::uuid, created_at
  FROM companies;

INSERT INTO tenant_role_grants (company_id, role_id, label, grants,
    updated_at)
  SELECT c.id, r.role_id, r.label, '{}', c.created_at
  FROM companies c CROSS JOIN (VALUES ('owner', 'Owner'), ('hr', 'HR'),
    ('manager', 'Manager'), ('employee', 'Employee'))
    AS r (role_id, label);

ALTER TABLE companies FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_profile FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_current FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_role_grants FORCE ROW LEVEL SECURITY;
