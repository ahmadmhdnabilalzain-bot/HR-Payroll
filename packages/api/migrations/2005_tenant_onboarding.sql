-- Tenant configuration, step 5 of 10. The onboarding checklist of a
-- client: identity, sector, modules, rule-pack review, imports, who
-- signs, templates, integrations, security, a parallel payroll run,
-- sign-off and go-live. Each step has a state, an owner and evidence.

CREATE TABLE tenant_onboarding_steps (
  company_id uuid NOT NULL REFERENCES companies (id),
  step text NOT NULL CHECK (step ~ '^[a-z][a-z0-9-]{0,63}$'),
  state text NOT NULL DEFAULT 'todo'
    CHECK (state IN ('todo', 'doing', 'blocked', 'done')),
  owner_user uuid,
  evidence text,
  done_on date,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, step),
  CHECK (state <> 'done' OR done_on IS NOT NULL)
);

ALTER TABLE tenant_onboarding_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_onboarding_steps FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_onboarding_steps_tenant ON tenant_onboarding_steps
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON tenant_onboarding_steps TO payroll_app;
