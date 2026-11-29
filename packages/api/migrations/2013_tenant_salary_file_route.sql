-- Tenant configuration, step 10 (engine and API): the salary-file route
-- of a tenant (spec 2.5, `payroll.wps`). The configuration pack is the
-- source; this column is the value the API reads for the request, so a
-- route never needs the pack to be resolved in the request path. It is
-- written only together with the config version that set it (the guard
-- below), exactly like the sector.
--
-- `required` is the default and the value the 2010 backfill gives every
-- existing company: their WPS settings are what the API already asks
-- for. The product states no value as lawful; the client sets its own
-- route, and a company with no profile row is read as `required`.
--
-- Numbered 2013: 2011 and 2012 are reserved by the spec and have no
-- file.

ALTER TABLE tenant_profile
  ADD COLUMN wps_route text NOT NULL DEFAULT 'required'
    CONSTRAINT tenant_profile_wps_route
    CHECK (wps_route IN ('required', 'excluded', 'unconfirmed'));

-- The guard of 2009, now also holding the route: it changes only in the
-- same transaction as a new config version.
CREATE OR REPLACE FUNCTION tenant_profile_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.company_id <> OLD.company_id OR NEW.kind <> OLD.kind THEN
    RAISE EXCEPTION 'a tenant keeps its kind';
  END IF;
  IF (NEW.sector <> OLD.sector OR
      NEW.sub_profile IS DISTINCT FROM OLD.sub_profile OR
      NEW.wps_route <> OLD.wps_route) AND
     NOT EXISTS (SELECT 1 FROM tenant_config_versions v
       WHERE v.company_id = NEW.company_id
         AND v.xmin::text = (txid_current() % 4294967296)::text) THEN
    RAISE EXCEPTION 'the sector and the route change only through an '
      'applied pack';
  END IF;
  RETURN NEW;
END $$;
