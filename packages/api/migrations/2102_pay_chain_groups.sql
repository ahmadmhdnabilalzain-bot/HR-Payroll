-- The pay run's sign-off chain, per pay group (LEDGER 24bg follow-up).
--
-- The server has no pay groups of its own yet, so a group is an opaque
-- key (lower-case words and digits). A company may set a chain for a
-- group; versioned and insert-only like pay_run_chain_versions, whose
-- rows stay the company chain (the null group). A group with no chain
-- uses the company chain, and a company with neither keeps the two-step
-- behaviour, so nothing changes for a company that sets no group chain.

CREATE TABLE pay_group_chain_versions (
  company_id uuid NOT NULL REFERENCES companies (id),
  pay_group text NOT NULL CHECK (pay_group ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  version integer NOT NULL CHECK (version >= 1),
  -- [{ "who": "hr" | "finance" | "owner", "mfaStepUp": boolean }, ...]
  steps jsonb NOT NULL CHECK (jsonb_typeof(steps) = 'array'
    AND jsonb_array_length(steps) BETWEEN 2 AND 5),
  set_by uuid NOT NULL,
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, pay_group, version)
);

-- The group whose chain a run copied (null: the company chain). With
-- chain_version it names the exact version the run started under.
ALTER TABLE pay_runs
  ADD COLUMN pay_group text CHECK (pay_group IS NULL
    OR pay_group ~ '^[a-z0-9][a-z0-9-]{0,39}$');

ALTER TABLE pay_group_chain_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_group_chain_versions FORCE ROW LEVEL SECURITY;
CREATE POLICY pay_group_chain_versions_tenant ON pay_group_chain_versions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT ON pay_group_chain_versions TO payroll_app;
