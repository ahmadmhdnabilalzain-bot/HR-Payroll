-- Hiring requisition extras (LEDGER 24cf): the allowance breakdown, the
-- years and nationality asked, the job words and the chain. Every new
-- column is nullable or has a default, so rows written before this
-- migration read exactly as they did. Pay stays in whole fils.
ALTER TABLE requisitions
  ADD COLUMN reason_kind text
    CHECK (reason_kind IN ('new', 'replacement')),
  ADD COLUMN replaces_name text,
  ADD COLUMN start_date date,
  ADD COLUMN urgency text CHECK (urgency IN ('normal', 'high', 'urgent')),
  ADD COLUMN time_to_fill_days integer
    CHECK (time_to_fill_days BETWEEN 1 AND 365),
  ADD COLUMN grade integer CHECK (grade BETWEEN 1 AND 50),
  ADD COLUMN job_description text,
  ADD COLUMN must_have jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(must_have) = 'array'),
  ADD COLUMN nice_to_have jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(nice_to_have) = 'array'),
  ADD COLUMN template_id text,
  ADD COLUMN pkg_basic_fils bigint CHECK (pkg_basic_fils > 0),
  ADD COLUMN pkg_housing_fils bigint CHECK (pkg_housing_fils >= 0),
  ADD COLUMN pkg_transport_fils bigint CHECK (pkg_transport_fils >= 0),
  ADD COLUMN pkg_other_fils bigint CHECK (pkg_other_fils >= 0),
  ADD COLUMN years_min integer CHECK (years_min BETWEEN 0 AND 40),
  ADD COLUMN nationality text,
  ADD COLUMN reason_note text,
  -- The package is all four parts or none.
  ADD CONSTRAINT requisitions_pkg_whole CHECK (
    (pkg_basic_fils IS NULL) = (pkg_housing_fils IS NULL)
    AND (pkg_basic_fils IS NULL) = (pkg_transport_fils IS NULL)
    AND (pkg_basic_fils IS NULL) = (pkg_other_fils IS NULL));
