-- E-invoicing readiness, finance slice F (LEDGER 24ad): the scope
-- switch per entity. The table holds what a person entered and nothing
-- else: it records no acceptance by any authority and compares no date
-- with the clock. Plan 12 named this table; its other columns (provider
-- appointment evidence) join when Plan 12 lands.
CREATE TABLE einvoicing_readiness (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  scope text NOT NULL DEFAULT 'unset' CHECK (scope IN ('unset', 'in',
    'out')),
  revenue_fils bigint CHECK (revenue_fils IS NULL OR revenue_fils >= 0),
  provider_appointed_on date,
  note text CHECK (note IS NULL OR char_length(note) BETWEEN 1 AND 300),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, entity_id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id)
);
CREATE TRIGGER einvoicing_readiness_no_delete
  BEFORE DELETE ON einvoicing_readiness
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();
ALTER TABLE einvoicing_readiness ENABLE ROW LEVEL SECURITY;
ALTER TABLE einvoicing_readiness FORCE ROW LEVEL SECURITY;
CREATE POLICY einvoicing_readiness_tenant ON einvoicing_readiness
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT ON einvoicing_readiness TO payroll_app;
GRANT UPDATE (scope, revenue_fils, provider_appointed_on, note, version,
  updated_by, updated_at) ON einvoicing_readiness TO payroll_app;
