-- Plan 11 Task 9: the evidence locker (Ruling 20). An item is never
-- changed or deleted, except that `superseded_by` is set once (null to
-- a value) when a newer item replaces it. No retention period is
-- stated or enforced (the figure is not verified).

CREATE TABLE evidence_items (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  category text NOT NULL CHECK (category IN ('trade-licence',
    'establishment-card', 'mohre-contract', 'wps-bank-confirmation',
    'gpssa-receipt', 'policy', 'inspection-pack', 'other')),
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 200),
  year integer,
  month integer CHECK (month BETWEEN 1 AND 12),
  employee_id uuid,
  file_id uuid NOT NULL,
  superseded_by uuid,
  added_by uuid NOT NULL,
  added_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  CHECK ((year IS NULL) = (month IS NULL)),
  FOREIGN KEY (company_id, file_id) REFERENCES files (company_id, id),
  FOREIGN KEY (company_id, employee_id)
    REFERENCES employees (company_id, id)
);

CREATE FUNCTION evidence_items_immutable() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'evidence items are never deleted';
  END IF;
  IF OLD.superseded_by IS NOT NULL OR NEW.superseded_by IS NULL OR
    (to_jsonb(NEW) - 'superseded_by') <> (to_jsonb(OLD) - 'superseded_by')
  THEN
    RAISE EXCEPTION 'evidence items change only to name a replacement';
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER evidence_items_immutable
  BEFORE UPDATE OR DELETE ON evidence_items
  FOR EACH ROW EXECUTE FUNCTION evidence_items_immutable();

ALTER TABLE evidence_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence_items FORCE ROW LEVEL SECURITY;
CREATE POLICY evidence_items_tenant ON evidence_items
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON evidence_items TO payroll_app;
GRANT UPDATE (superseded_by) ON evidence_items TO payroll_app;
