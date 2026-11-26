-- Plan 12: corporate tax worksheets. The company's accounting figures
-- are sealed with the company key (inputs_enc, Ruling 14). A draft's
-- result is worked out on read; finalising stores it sealed the same
-- way (result_enc), and a final row never changes again (trigger).

CREATE TABLE ct_worksheets (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  period_start date NOT NULL,
  period_end date NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'final')),
  version integer NOT NULL CHECK (version >= 0),
  inputs_enc text,
  result_enc text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (company_id, period_start),
  UNIQUE (company_id, id),
  CHECK (period_start <= period_end),
  CHECK (status <> 'final' OR (inputs_enc IS NOT NULL AND
    result_enc IS NOT NULL))
);

CREATE FUNCTION ct_worksheets_final() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF OLD.status = 'final' THEN
    RAISE EXCEPTION 'corporate tax worksheet % is final', OLD.id;
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER ct_worksheets_final
  BEFORE UPDATE ON ct_worksheets
  FOR EACH ROW EXECUTE FUNCTION ct_worksheets_final();

ALTER TABLE ct_worksheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ct_worksheets FORCE ROW LEVEL SECURITY;
CREATE POLICY ct_worksheets_tenant ON ct_worksheets
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON ct_worksheets TO payroll_app;
