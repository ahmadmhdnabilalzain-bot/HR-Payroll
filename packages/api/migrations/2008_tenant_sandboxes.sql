-- Tenant configuration, step 8 of 10. A sandbox is a separate company
-- with kind 'sandbox' (migration 2001), made from a pack and a seed
-- generator, holding fictional data only. This table records where it
-- came from and when it expires. A sandbox is never fed production
-- data, and promotion applies the pack's config to the production
-- tenant through review; the seed never moves.

CREATE TABLE tenant_sandboxes (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  source_digest text NOT NULL CHECK (source_digest ~ '^sha256-[0-9a-f]{64}$'),
  seed_profile text NOT NULL,
  seed_rng integer NOT NULL,
  expires_at timestamptz NOT NULL,
  reset_count integer NOT NULL DEFAULT 0 CHECK (reset_count >= 0),
  created_at timestamptz NOT NULL
);

ALTER TABLE tenant_sandboxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_sandboxes FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_sandboxes_tenant ON tenant_sandboxes
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON tenant_sandboxes TO payroll_app;
