-- Plan 12: VAT returns, one per company period. A return the owner
-- has marked filed (by hand on EmaraTax) never changes again; the
-- trigger refuses any update of such a row, whoever runs it.

CREATE TABLE vat_returns (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  period_start date NOT NULL,
  period_end date NOT NULL,
  due_date date NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'marked-filed')),
  version integer NOT NULL CHECK (version >= 1),
  inputs jsonb NOT NULL,
  result jsonb NOT NULL,
  document_ids jsonb NOT NULL,
  snapshot_hash text NOT NULL CHECK (snapshot_hash ~ '^[0-9a-f]{64}$'),
  -- The TRN and legal name the return was computed (and filed) under.
  trn text NOT NULL,
  legal_name text NOT NULL,
  filed_on date,
  fta_reference text,
  marked_by uuid,
  marked_at timestamptz,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (company_id, period_start),
  UNIQUE (company_id, id),
  CHECK (period_start <= period_end),
  CHECK ((status = 'marked-filed') = (filed_on IS NOT NULL AND
    fta_reference IS NOT NULL AND marked_by IS NOT NULL AND
    marked_at IS NOT NULL))
);

CREATE FUNCTION vat_returns_filed() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF OLD.status = 'marked-filed' THEN
    RAISE EXCEPTION 'VAT return % is marked-filed', OLD.id;
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER vat_returns_filed
  BEFORE UPDATE ON vat_returns
  FOR EACH ROW EXECUTE FUNCTION vat_returns_filed();

ALTER TABLE vat_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE vat_returns FORCE ROW LEVEL SECURITY;
CREATE POLICY vat_returns_tenant ON vat_returns
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON vat_returns TO payroll_app;
