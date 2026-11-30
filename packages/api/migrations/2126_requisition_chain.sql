-- The chain that signs a requisition and the steps taken so far. The
-- default is the one-step chain (HR alone): before chains existed one
-- decision by an owner or HR opened a requisition, which is that chain.
ALTER TABLE requisitions
  ADD COLUMN chain text NOT NULL DEFAULT 'hr-only'
    CHECK (chain IN ('hr-only', 'hr-gm', 'hr-finance-gm')),
  ADD COLUMN signs jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(signs) = 'array');

-- The owner role has no BYPASSRLS and RLS is forced here, so the
-- backfill would see no rows: lift FORCE for the data statement only
-- and restore it (the pattern of migrations 905 and 2010).
ALTER TABLE requisitions NO FORCE ROW LEVEL SECURITY;

-- Backfill, NULL-safe: a requisition already decided in favour has its
-- one HR step. A row with no decider (or still pending) keeps no step.
UPDATE requisitions
   SET signs = jsonb_build_array(jsonb_build_object('seat', 'hr',
         'by', decided_by, 'at', decided_at))
 WHERE status IN ('open', 'filled')
   AND decided_by IS NOT NULL
   AND decided_at IS NOT NULL
   AND signs = '[]'::jsonb;

ALTER TABLE requisitions FORCE ROW LEVEL SECURITY;
