-- Tenant configuration, guards, security review item 10 (the parts that
-- need no change to a ruling and break no existing record).
--
-- 1. A reviewer on a config version is a real user. (The column stays
--    nullable: the wps-route change writes versions with no reviewer,
--    and the backfill version has none. Requiring a reviewer, and that
--    the reviewer holds a live membership in the company, waits for the
--    pack registry that decides who may review: see LEDGER 24ae.)
ALTER TABLE tenant_config_versions
  ADD CONSTRAINT tenant_config_versions_reviewed_by_fk
  FOREIGN KEY (reviewed_by) REFERENCES users (id);

-- 2. An outbound integration may be switched on only for a company
--    with a production profile. Before, a company with no profile row
--    counted as "not a sandbox" and could switch one on (fail open);
--    now it is refused until its profile exists.
CREATE OR REPLACE FUNCTION tenant_sandbox_no_outbound() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.module_id LIKE 'integration:%'
     AND coalesce((NEW.settings ->> 'enabled')::boolean, false) THEN
    IF EXISTS (SELECT 1 FROM tenant_profile p
         WHERE p.company_id = NEW.company_id AND p.kind = 'sandbox') THEN
      RAISE EXCEPTION 'a sandbox cannot enable an outbound integration';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM tenant_profile p
         WHERE p.company_id = NEW.company_id
           AND p.kind = 'production') THEN
      RAISE EXCEPTION 'an outbound integration needs a production profile';
    END IF;
  END IF;
  RETURN NEW;
END $$;
