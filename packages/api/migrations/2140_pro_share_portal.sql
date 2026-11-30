-- The PRO share portal (LEDGER 24ae item 7, 24df). A request to an
-- outside PRO is a case with its own reference (PRO-0001, counted per
-- company). HR shares it by a link: 32 random bytes, kept ONLY as a
-- SHA-256 hash (the token itself is shown once, at creation, and is
-- never stored). A link has an expiry, can be revoked, and belongs to
-- one case and one step (the request, then the invoice).
--
-- The PRO's answers (a quotation with promised days, later an invoice)
-- are append only in `pro_submissions`; the match flags (a different
-- total, a duplicate invoice) are stored with each invoice. No column
-- holds pay, a bank account, an ID number or another person's data.
-- Row-level security keeps each company to itself; the one lookup that
-- must run before the company is known (a public link) is the
-- definer function below, which returns the company and link ids only.

CREATE TABLE pro_cases (
  company_id uuid NOT NULL REFERENCES companies (id),
  id uuid NOT NULL,
  seq integer NOT NULL CHECK (seq >= 1),
  ref text NOT NULL CHECK (ref ~ '^PRO-[0-9]{4,}$'),
  paper_kind text NOT NULL CHECK (paper_kind IN ('labour-card',
    'insurance', 'visa', 'emirates-id', 'passport', 'licence', 'other')),
  request_type text NOT NULL CHECK (length(request_type) BETWEEN 2 AND 120),
  holder_name text CHECK (length(holder_name) BETWEEN 1 AND 120),
  request text NOT NULL DEFAULT '' CHECK (length(request) <= 1000),
  needed_by date,
  state text NOT NULL CHECK (state IN ('requested', 'quoted',
    'invoiced', 'closed')),
  raised_by uuid NOT NULL,
  raised_at timestamptz NOT NULL,
  paid_total bigint CHECK (paid_total > 0),
  paid_on date,
  paid_method text CHECK (paid_method IN ('transfer', 'cheque')),
  paid_by uuid,
  closed_at timestamptz,
  closed_by uuid,
  PRIMARY KEY (company_id, id),
  UNIQUE (company_id, seq),
  UNIQUE (company_id, ref),
  CHECK ((paid_total IS NULL) = (paid_on IS NULL)
    AND (paid_total IS NULL) = (paid_method IS NULL))
);

CREATE TABLE pro_share_links (
  company_id uuid NOT NULL REFERENCES companies (id),
  id uuid NOT NULL,
  case_id uuid NOT NULL,
  scope text NOT NULL CHECK (scope IN ('request', 'invoice')),
  token_hash text NOT NULL CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  revoked_by uuid,
  opened integer NOT NULL DEFAULT 0 CHECK (opened >= 0),
  last_opened_at timestamptz,
  PRIMARY KEY (company_id, id),
  UNIQUE (token_hash),
  CHECK (expires_at > created_at),
  FOREIGN KEY (company_id, case_id) REFERENCES pro_cases (company_id, id)
);

CREATE INDEX pro_share_links_case ON pro_share_links (company_id, case_id);

CREATE TABLE pro_submissions (
  company_id uuid NOT NULL REFERENCES companies (id),
  id uuid NOT NULL,
  case_id uuid NOT NULL,
  link_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('quotation', 'invoice')),
  total bigint NOT NULL CHECK (total > 0),
  days integer CHECK (days BETWEEN 1 AND 365),
  reference text CHECK (length(reference) BETWEEN 1 AND 60),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 1000),
  flags text[] NOT NULL DEFAULT '{}',
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, id),
  FOREIGN KEY (company_id, case_id) REFERENCES pro_cases (company_id, id),
  FOREIGN KEY (company_id, link_id)
    REFERENCES pro_share_links (company_id, id),
  CHECK ((kind = 'quotation') = (days IS NOT NULL)),
  CHECK ((kind = 'invoice') = (reference IS NOT NULL))
);

CREATE INDEX pro_submissions_case ON pro_submissions (company_id, case_id,
  submitted_at);
CREATE INDEX pro_submissions_reference ON pro_submissions (company_id,
  lower(reference)) WHERE kind = 'invoice';

ALTER TABLE pro_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE pro_cases FORCE ROW LEVEL SECURITY;
ALTER TABLE pro_share_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE pro_share_links FORCE ROW LEVEL SECURITY;
ALTER TABLE pro_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pro_submissions FORCE ROW LEVEL SECURITY;

CREATE POLICY pro_cases_tenant ON pro_cases
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY pro_share_links_tenant ON pro_share_links
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY pro_submissions_tenant ON pro_submissions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

-- The lookup function below runs as the table owner, and forced row
-- level security applies to the owner too: this policy lets the owner
-- (current_user inside the function, never the runtime role) read links
-- while no company is set.
DO $$
BEGIN
  EXECUTE format('CREATE POLICY pro_share_links_lookup
    ON pro_share_links FOR SELECT
    USING (app_company_id() IS NULL AND current_user = %L)',
    current_user);
END
$$;

GRANT SELECT, INSERT, UPDATE ON pro_cases, pro_share_links TO payroll_app;
GRANT SELECT, INSERT ON pro_submissions TO payroll_app;

-- A public link arrives with a token and no company. The caller hashes
-- the token; this returns the company and link ids for that hash (or
-- no row). Everything else is read afterwards under the company's own
-- row-level security.
CREATE FUNCTION pro_link_lookup(p_hash text)
  RETURNS TABLE (company_id uuid, link_id uuid)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path FROM CURRENT
  AS $$
    SELECT l.company_id, l.id FROM pro_share_links l
    WHERE l.token_hash = p_hash
  $$;

REVOKE ALL ON FUNCTION pro_link_lookup(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pro_link_lookup(text) TO payroll_app;
