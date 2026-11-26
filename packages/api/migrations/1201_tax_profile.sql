-- Plan 12: the company tax profile (one row per company, optimistic
-- version) and company-tagged VAT categories. No statutory value is
-- stored here; rates and dates live in the engine packs.

CREATE TABLE tax_profiles (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  version integer NOT NULL CHECK (version >= 1),
  body jsonb NOT NULL,
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL
);

CREATE TABLE tax_categories (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  code text NOT NULL CHECK (code ~ '^[a-z][a-z0-9-]{0,31}$'),
  name text NOT NULL,
  name_ar text,
  treatment text NOT NULL CHECK (treatment IN ('standard', 'zero-rated',
    'exempt', 'out-of-scope', 'reverse-charge')),
  direction text NOT NULL CHECK (direction IN ('sale', 'purchase',
    'both')),
  status text NOT NULL CHECK (status IN ('active', 'retired')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, code),
  UNIQUE (company_id, id),
  CHECK (treatment <> 'reverse-charge' OR direction = 'purchase')
);

ALTER TABLE tax_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE tax_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_categories FORCE ROW LEVEL SECURITY;

CREATE POLICY tax_profiles_tenant ON tax_profiles
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY tax_categories_tenant ON tax_categories
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON tax_profiles, tax_categories
  TO payroll_app;
