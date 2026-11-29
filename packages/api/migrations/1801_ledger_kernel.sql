-- Finance slice A0 (spec 3.2, 3.5, Appendix A): the legal entity, the
-- typed chart of accounts, the versioned export code per account and
-- the company-defined dimension values. No journals yet (slice A1a).
--
-- No DELETE grant anywhere (an account is deactivated, never deleted).
-- Settings are not a table here: they live in tenant configuration's
-- module settings; only what other tables need as columns is stored
-- (entity mode and fiscal year, the chart, the export codes).

CREATE TABLE ledger_entities (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  code text NOT NULL CHECK (code ~ '^[A-Z0-9-]{1,12}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  name_ar text CHECK (name_ar IS NULL
    OR char_length(name_ar) BETWEEN 1 AND 200),
  -- The entity's tax registration number: 15 digits, as the FTA issues.
  trn text CHECK (trn IS NULL OR trn ~ '^[0-9]{15}$'),
  -- The representative member's group id, when in a tax group.
  tax_group_id text CHECK (tax_group_id IS NULL
    OR tax_group_id ~ '^[A-Za-z0-9-]{1,30}$'),
  -- The emirate of the fixed establishment (ER 72(2)).
  emirate text CHECK (emirate IS NULL OR emirate IN ('abu-dhabi', 'dubai',
    'sharjah', 'ajman', 'umm-al-quwain', 'ras-al-khaimah', 'fujairah')),
  mode text NOT NULL CHECK (mode IN ('sub-ledger', 'books')),
  -- No default: a person sets it (Appendix F).
  fiscal_year_start_month smallint NOT NULL
    CHECK (fiscal_year_start_month BETWEEN 1 AND 12),
  -- UAE only: the base currency is the dirham (spec 3.5).
  base_currency text NOT NULL DEFAULT 'AED' CHECK (base_currency = 'AED'),
  -- The template the chart was copied from (provenance; set once).
  chart_template text CHECK (chart_template IN ('bank', 'insurer', 'sme')),
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  UNIQUE (company_id, code)
);

CREATE TABLE ledger_accounts (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  code text NOT NULL CHECK (code ~ '^[0-9]{4}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  -- Required (R31). A draft until a native reader signs it off.
  name_ar text NOT NULL CHECK (char_length(name_ar) BETWEEN 1 AND 120),
  name_ar_reviewed boolean NOT NULL DEFAULT false,
  type text NOT NULL CHECK (type IN ('asset', 'liability', 'equity',
    'income', 'expense')),
  normal_side text NOT NULL CHECK (normal_side IN ('debit', 'credit')),
  -- True when the normal side is opposite the type's natural side.
  contra boolean NOT NULL DEFAULT false,
  class text NOT NULL DEFAULT 'normal' CHECK (class IN ('normal',
    'pay-confidential', 'tax', 'clearing')),
  modes text[] NOT NULL CHECK (cardinality(modes) BETWEEN 1 AND 2
    AND modes <@ ARRAY['sub-ledger', 'books']::text[]),
  profile text CHECK (profile IS NULL OR profile IN ('insurer')),
  ct_tag text CHECK (ct_tag IN ('deductible', 'non-deductible-fine',
    'entertainment-partial', 'donation-review', 'capital', 'interest',
    'related-party-review', 'not-applicable')),
  -- A tax code key; the foreign key is added with tax_codes (1802).
  default_tax_code text CHECK (default_tax_code IS NULL
    OR default_tax_code ~ '^[A-Z][A-Z0-9-]{0,7}$'),
  -- Per mode: own line, or net against another account.
  presentation jsonb NOT NULL DEFAULT '{}'
    CHECK (jsonb_typeof(presentation) = 'object'),
  -- A wrong-side balance is shown with its sign, or blocks the close.
  wrong_side text NOT NULL DEFAULT 'show'
    CHECK (wrong_side IN ('show', 'block-close')),
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, entity_id, code),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  -- The normal side follows the type, flipped for a contra account.
  CHECK ((normal_side = 'debit')
    = ((type IN ('asset', 'expense')) <> contra)),
  -- Only an expense carries a corporate tax tag (spec 3.8).
  CHECK ((type = 'expense') = (ct_tag IS NOT NULL)),
  CHECK (wrong_side = 'show' OR class = 'clearing')
);

-- The export code per target (the client's own GL code; their chart is
-- theirs). Blank until Setup fills it; a change is a new version.
CREATE TABLE ledger_ext_map (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  account_code text NOT NULL,
  target text NOT NULL CHECK (target ~ '^[a-z][a-z0-9-]{0,39}$'),
  version integer NOT NULL CHECK (version >= 1),
  ext_code text NOT NULL CHECK (char_length(ext_code) <= 40),
  set_by uuid NOT NULL,
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, entity_id, account_code, target, version),
  FOREIGN KEY (company_id, entity_id, account_code)
    REFERENCES ledger_accounts (company_id, entity_id, code)
);

-- Values finance itself stores for a dimension (spec 3.5): today only
-- the insurer's business line. Branch and cost centre belong to tenant
-- configuration; the project follows Plan 16; the employee is a sealed
-- reference. The kind list mirrors the dimension registry in the
-- contract (a test pins it).
CREATE TABLE ledger_dimension_values (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  kind text NOT NULL CHECK (kind IN ('business-line')),
  code text NOT NULL CHECK (code ~ '^[a-z][a-z0-9-]{0,39}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  name_ar text NOT NULL CHECK (char_length(name_ar) BETWEEN 1 AND 120),
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  UNIQUE (company_id, kind, code)
);

-- What never changes once an entity or account exists: its identity,
-- and the meaning of a code (type, side, class). Names, tags and
-- activity may.
CREATE FUNCTION ledger_entities_locked() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.code <> OLD.code OR NEW.mode <> OLD.mode
    OR NEW.fiscal_year_start_month <> OLD.fiscal_year_start_month
    OR NEW.created_at <> OLD.created_at
    OR NEW.created_by <> OLD.created_by
    OR (OLD.chart_template IS NOT NULL
      AND NEW.chart_template IS DISTINCT FROM OLD.chart_template) THEN
    RAISE EXCEPTION 'an entity keeps its code, mode, fiscal year and '
      'chart template';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER ledger_entities_locked
  BEFORE UPDATE ON ledger_entities
  FOR EACH ROW EXECUTE FUNCTION ledger_entities_locked();

CREATE FUNCTION ledger_accounts_locked() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF NEW.company_id <> OLD.company_id OR NEW.entity_id <> OLD.entity_id
    OR NEW.code <> OLD.code OR NEW.type <> OLD.type
    OR NEW.normal_side <> OLD.normal_side OR NEW.contra <> OLD.contra
    OR NEW.class <> OLD.class OR NEW.created_at <> OLD.created_at
    OR NEW.created_by <> OLD.created_by THEN
    RAISE EXCEPTION 'a code never changes meaning: type, side and class '
      'are fixed';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER ledger_accounts_locked
  BEFORE UPDATE ON ledger_accounts
  FOR EACH ROW EXECUTE FUNCTION ledger_accounts_locked();

CREATE FUNCTION ledger_append_only() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END
$$;
CREATE TRIGGER ledger_ext_map_append_only
  BEFORE UPDATE OR DELETE ON ledger_ext_map
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

ALTER TABLE ledger_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entities FORCE ROW LEVEL SECURITY;
ALTER TABLE ledger_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_accounts FORCE ROW LEVEL SECURITY;
ALTER TABLE ledger_ext_map ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_ext_map FORCE ROW LEVEL SECURITY;
ALTER TABLE ledger_dimension_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_dimension_values FORCE ROW LEVEL SECURITY;

CREATE POLICY ledger_entities_tenant ON ledger_entities
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY ledger_accounts_tenant ON ledger_accounts
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY ledger_ext_map_tenant ON ledger_ext_map
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY ledger_dimension_values_tenant ON ledger_dimension_values
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

-- Column-level UPDATE: only what may change. No DELETE.
GRANT SELECT, INSERT ON ledger_entities, ledger_accounts, ledger_ext_map,
  ledger_dimension_values TO payroll_app;
GRANT UPDATE (name, name_ar, trn, tax_group_id, emirate, chart_template,
  active)
  ON ledger_entities TO payroll_app;
GRANT UPDATE (name, name_ar, name_ar_reviewed, modes, profile, ct_tag,
  default_tax_code, presentation, wrong_side, active, updated_at)
  ON ledger_accounts TO payroll_app;
GRANT UPDATE (name, name_ar, active) ON ledger_dimension_values
  TO payroll_app;
