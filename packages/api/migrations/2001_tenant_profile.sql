-- Tenant configuration (spec 2026-11-29, section 4.3), step 1 of 10.
-- The profile of a tenant: production or sandbox, the sector and the
-- versions of the base and sector layers it was built on. The layers
-- themselves are files in the repo (packages/tenant/layers), so no
-- global table is added and the global allowlist stays at five tables.

CREATE TABLE tenant_profile (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  kind text NOT NULL DEFAULT 'production'
    CHECK (kind IN ('production', 'sandbox')),
  sector text NOT NULL CHECK (sector IN ('bank', 'insurer', 'sme')),
  sub_profile text CHECK (sub_profile IN ('hospitality', 'logistics',
    'construction', 'retail', 'professional-services')),
  base_version text NOT NULL,
  sector_version text NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  CHECK (sub_profile IS NULL OR sector = 'sme')
);

ALTER TABLE tenant_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_profile FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_profile_tenant ON tenant_profile
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

-- No DELETE: a tenant keeps its profile.
GRANT SELECT, INSERT, UPDATE ON tenant_profile TO payroll_app;
