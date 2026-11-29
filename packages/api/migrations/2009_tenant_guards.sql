-- Tenant configuration, step 9 of 10: the guards (spec 4.2, item 4).
-- Plain triggers, so the rules hold for any code path.

-- A config version is never changed or removed.
CREATE FUNCTION tenant_config_versions_immutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'a tenant config version is never changed or removed';
END $$;

CREATE TRIGGER tenant_config_versions_immutable
  BEFORE UPDATE OR DELETE ON tenant_config_versions
  FOR EACH ROW EXECUTE FUNCTION tenant_config_versions_immutable();

-- The kind never changes after creation, and the sector (or the
-- sub-profile) changes only together with a new config version written
-- in the same transaction, that is, through an applied pack.
CREATE FUNCTION tenant_profile_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.company_id <> OLD.company_id OR NEW.kind <> OLD.kind THEN
    RAISE EXCEPTION 'a tenant keeps its kind';
  END IF;
  IF (NEW.sector <> OLD.sector OR
      NEW.sub_profile IS DISTINCT FROM OLD.sub_profile) AND
     NOT EXISTS (SELECT 1 FROM tenant_config_versions v
       WHERE v.company_id = NEW.company_id
         AND v.xmin::text = (txid_current() % 4294967296)::text) THEN
    RAISE EXCEPTION 'the sector changes only through an applied pack';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER tenant_profile_guard BEFORE UPDATE ON tenant_profile
  FOR EACH ROW EXECUTE FUNCTION tenant_profile_guard();

-- A sandbox cannot switch an outbound integration on.
CREATE FUNCTION tenant_sandbox_no_outbound() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.module_id LIKE 'integration:%'
     AND coalesce((NEW.settings ->> 'enabled')::boolean, false)
     AND EXISTS (SELECT 1 FROM tenant_profile p
       WHERE p.company_id = NEW.company_id AND p.kind = 'sandbox') THEN
    RAISE EXCEPTION 'a sandbox cannot enable an outbound integration';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER tenant_sandbox_no_outbound
  BEFORE INSERT OR UPDATE ON tenant_module_settings
  FOR EACH ROW EXECUTE FUNCTION tenant_sandbox_no_outbound();

-- Only a sandbox profile may have a sandbox row.
CREATE FUNCTION tenant_sandboxes_only_sandbox() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM tenant_profile p
    WHERE p.company_id = NEW.company_id AND p.kind = 'sandbox') THEN
    RAISE EXCEPTION 'only a sandbox tenant has a sandbox record';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER tenant_sandboxes_only_sandbox
  BEFORE INSERT ON tenant_sandboxes
  FOR EACH ROW EXECUTE FUNCTION tenant_sandboxes_only_sandbox();
