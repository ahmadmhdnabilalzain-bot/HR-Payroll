-- Tenant configuration guards, the part 2017 left open (security review
-- item 10, LEDGER 24ai).
--
-- 1. A company has a profile row from signup. The route is no longer
--    "no row" but NULL ("not chosen"); a company with no profile row at
--    all is made one below.
-- 2. A pack that sets a key the client owns (letterhead, who signs,
--    security, retention) needs a reviewer.
-- 3. A reviewer holds a live owner or hr membership in the company.
-- 4. A sector change needs a version that has a reviewer.
-- 5. A version that holds a pack (not a route change) carries its
--    signature.

-- 1. NULL means no route was chosen (it reads as `required`, as
--    before). Existing rows keep the value they have.
ALTER TABLE tenant_profile ALTER COLUMN wps_route DROP NOT NULL;

-- Companies made after migration 2010 have no profile, version or role
-- grants. Give them the same rows 2010 gave the older companies, with
-- the route not chosen (that is what "no row" meant). FORCE is lifted
-- for the data statements only and restored below (the pattern of 2010).
ALTER TABLE companies NO FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_profile NO FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_versions NO FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_current NO FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_role_grants NO FORCE ROW LEVEL SECURITY;

INSERT INTO tenant_profile (company_id, kind, sector, sub_profile,
    base_version, sector_version, created_at, updated_at, wps_route)
  SELECT c.id, 'production', 'sme', NULL, '1', '1', c.created_at,
    c.created_at, NULL
  FROM companies c
  WHERE NOT EXISTS (SELECT 1 FROM tenant_profile p
    WHERE p.company_id = c.id);

INSERT INTO tenant_config_versions (id, company_id, version, parent_id,
    digest, pack, applied_by, reviewed_by, created_at)
  SELECT ('c0' || substr(c.id::text, 3))::uuid, c.id, 1, NULL, 'backfill',
    '{}'::jsonb, NULL, NULL, c.created_at
  FROM companies c
  WHERE NOT EXISTS (SELECT 1 FROM tenant_config_versions v
    WHERE v.company_id = c.id);

INSERT INTO tenant_config_current (company_id, version_id, updated_at)
  SELECT c.id, v.id, c.created_at
  FROM companies c
  JOIN tenant_config_versions v ON v.company_id = c.id AND v.version = 1
  WHERE NOT EXISTS (SELECT 1 FROM tenant_config_current x
    WHERE x.company_id = c.id);

INSERT INTO tenant_role_grants (company_id, role_id, label, grants,
    updated_at)
  SELECT c.id, r.role_id, r.label, '{}', c.created_at
  FROM companies c CROSS JOIN (VALUES ('owner', 'Owner'), ('hr', 'HR'),
    ('manager', 'Manager'), ('employee', 'Employee'))
    AS r (role_id, label)
  WHERE NOT EXISTS (SELECT 1 FROM tenant_role_grants g
    WHERE g.company_id = c.id);

ALTER TABLE companies FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_profile FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_config_current FORCE ROW LEVEL SECURITY;
ALTER TABLE tenant_role_grants FORCE ROW LEVEL SECURITY;

-- 2. The keys the client owns (the same four as the pack review of
--    migration 2004): the letterhead, who signs, security and
--    retention. A pack spells a key nested (`security: {...}`) or as a
--    dotted path (`security.mfaRoles`); both count.
CREATE FUNCTION tenant_client_owned_keys(p_pack jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  k text;
BEGIN
  IF jsonb_typeof(p_pack -> 'config') IS DISTINCT FROM 'object' THEN
    RETURN false;
  END IF;
  FOR k IN SELECT jsonb_object_keys(p_pack -> 'config') LOOP
    IF k IN ('signing', 'security', 'retention')
       OR k LIKE 'signing.%' OR k LIKE 'security.%'
       OR k LIKE 'retention.%' OR k LIKE 'identity.letterhead%' THEN
      RETURN true;
    END IF;
    IF k = 'identity'
       AND jsonb_typeof(p_pack -> 'config' -> 'identity') = 'object'
       AND (p_pack -> 'config' -> 'identity') ? 'letterhead' THEN
      RETURN true;
    END IF;
  END LOOP;
  RETURN false;
END $$;

-- 2 and 3. Checked when a version is written: the reviewer is required
-- for a client-owned key, and a named reviewer is a live owner or hr
-- member of the same company (a revoked or foreign member is not).
CREATE FUNCTION tenant_config_version_review() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.reviewed_by IS NULL AND tenant_client_owned_keys(NEW.pack) THEN
    RAISE EXCEPTION 'a pack that sets a client-owned key needs a reviewer';
  END IF;
  IF NEW.reviewed_by IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM memberships m
    WHERE m.company_id = NEW.company_id AND m.user_id = NEW.reviewed_by
      AND m.revoked_at IS NULL AND m.role IN ('owner', 'hr')) THEN
    RAISE EXCEPTION 'the reviewer must hold a live owner or hr '
      'membership in the company';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER tenant_config_version_review
  BEFORE INSERT ON tenant_config_versions
  FOR EACH ROW EXECUTE FUNCTION tenant_config_version_review();

-- 3, for the review record: the reviewer is a live owner or hr member,
-- and the client's own approver (when there is one) a live owner.
CREATE FUNCTION tenant_pack_review_people() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM memberships m
    WHERE m.company_id = NEW.company_id AND m.user_id = NEW.reviewer
      AND m.revoked_at IS NULL AND m.role IN ('owner', 'hr')) THEN
    RAISE EXCEPTION 'the reviewer must hold a live owner or hr '
      'membership in the company';
  END IF;
  IF NEW.client_approver IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM memberships m
    WHERE m.company_id = NEW.company_id AND m.user_id = NEW.client_approver
      AND m.revoked_at IS NULL AND m.role = 'owner') THEN
    RAISE EXCEPTION 'the client approver must be a live owner of the '
      'company';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER tenant_pack_review_people
  BEFORE INSERT ON tenant_pack_reviews
  FOR EACH ROW EXECUTE FUNCTION tenant_pack_review_people();

-- 4. The kind never changes. The sector (or sub-profile) changes only
--    with a new config version written in the same transaction AND
--    that version has a reviewer. The route still needs only a version
--    (an owner's choice with MFA, not a client-owned key).
CREATE OR REPLACE FUNCTION tenant_profile_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.company_id <> OLD.company_id OR NEW.kind <> OLD.kind THEN
    RAISE EXCEPTION 'a tenant keeps its kind';
  END IF;
  IF (NEW.sector <> OLD.sector OR
      NEW.sub_profile IS DISTINCT FROM OLD.sub_profile) AND
     NOT EXISTS (SELECT 1 FROM tenant_config_versions v
       WHERE v.company_id = NEW.company_id
         AND v.reviewed_by IS NOT NULL
         AND v.xmin::text = (txid_current() % 4294967296)::text) THEN
    RAISE EXCEPTION 'the sector changes only through an applied pack '
      'that has a reviewer';
  END IF;
  IF NEW.wps_route IS DISTINCT FROM OLD.wps_route AND
     NOT EXISTS (SELECT 1 FROM tenant_config_versions v
       WHERE v.company_id = NEW.company_id
         AND v.xmin::text = (txid_current() % 4294967296)::text) THEN
    RAISE EXCEPTION 'the sector and the route change only through an '
      'applied pack';
  END IF;
  RETURN NEW;
END $$;

-- 5. A version that holds a pack (it has `packFormat`) carries the
--    pack's signature. This is a backstop: the signature is verified in
--    the application (api/src/tenant/pack-apply.ts); the database
--    cannot check ed25519, only that one is present. A route change,
--    the backfill and the signup version hold no pack.
ALTER TABLE tenant_config_versions
  ADD CONSTRAINT tenant_config_versions_pack_signed
  CHECK (NOT (pack ? 'packFormat') OR (pack ? 'signature'));
