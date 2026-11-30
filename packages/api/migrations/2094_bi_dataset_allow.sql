-- BI feed (REP-020): the per-client dataset allow-list. One row says
-- one API key (a client's token) may read one dataset. No row means
-- no access: default deny. Rows are set by the owner through the
-- admin route and read by the feed; dataset ids are checked against
-- the provider's list in the API, not here. Row-level security keeps
-- each company to itself.

CREATE TABLE bi_dataset_allow (
  company_id uuid NOT NULL REFERENCES companies (id),
  api_key_id uuid NOT NULL REFERENCES api_keys (id),
  dataset_id text NOT NULL CHECK (dataset_id ~ '^[a-z][a-z0-9-]{0,39}$'),
  created_at timestamptz NOT NULL,
  created_by uuid NOT NULL REFERENCES users (id),
  PRIMARY KEY (company_id, api_key_id, dataset_id)
);

CREATE INDEX bi_dataset_allow_key
  ON bi_dataset_allow (company_id, api_key_id);

ALTER TABLE bi_dataset_allow ENABLE ROW LEVEL SECURITY;
ALTER TABLE bi_dataset_allow FORCE ROW LEVEL SECURITY;
CREATE POLICY bi_dataset_allow_tenant ON bi_dataset_allow
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT, DELETE ON bi_dataset_allow TO payroll_app;
