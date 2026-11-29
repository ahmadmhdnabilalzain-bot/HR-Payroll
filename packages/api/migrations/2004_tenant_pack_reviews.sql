-- Tenant configuration, step 4 of 10. The review of a pack (spec 3.4):
-- the digest of the diff, who wrote it, who reviewed it and the
-- decision. The reviewer is never the author, and the keys the client
-- owns (letterhead, who-signs, security, retention) also need the
-- client's own approver.

CREATE TABLE tenant_pack_reviews (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  diff_digest text NOT NULL CHECK (diff_digest ~ '^sha256-[0-9a-f]{64}$'),
  author uuid NOT NULL,
  reviewer uuid NOT NULL,
  decision text NOT NULL CHECK (decision IN ('approved', 'rejected')),
  needs_client_approver boolean NOT NULL DEFAULT false,
  client_approver uuid,
  decided_at timestamptz NOT NULL,
  CHECK (reviewer <> author),
  CHECK (NOT needs_client_approver OR decision <> 'approved'
    OR client_approver IS NOT NULL)
);

ALTER TABLE tenant_pack_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_pack_reviews FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_pack_reviews_tenant ON tenant_pack_reviews
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

-- A review is a record: read and add only.
GRANT SELECT, INSERT ON tenant_pack_reviews TO payroll_app;
