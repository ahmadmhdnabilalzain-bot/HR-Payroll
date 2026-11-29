-- A bill whose journal was reversed is no longer booked (LEDGER 24bq).
-- The state is reached only from 'booked'; a payment proposal takes
-- booked bills only, so a reversed bill cannot enter one. Nothing else
-- in the guard changes.
ALTER TABLE bills DROP CONSTRAINT bills_status_check;
ALTER TABLE bills ADD CONSTRAINT bills_status_check CHECK (status IN
  ('draft', 'submitted', 'signed-off', 'declined', 'booked', 'reversed'));

CREATE OR REPLACE FUNCTION bills_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog
  AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'draft' OR NEW.decided_by IS NOT NULL
      OR NEW.booked_at IS NOT NULL THEN
      RAISE EXCEPTION 'a bill starts as an undecided draft';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.id <> OLD.id OR NEW.company_id <> OLD.company_id
    OR NEW.entity_id <> OLD.entity_id OR NEW.created_by <> OLD.created_by
    OR NEW.kind <> OLD.kind OR NEW.source <> OLD.source
    OR NEW.read_id IS DISTINCT FROM OLD.read_id THEN
    RAISE EXCEPTION 'a bill keeps its identity';
  END IF;
  IF OLD.status <> 'draft' AND (
      NEW.supplier_id <> OLD.supplier_id
      OR NEW.number IS DISTINCT FROM OLD.number
      OR NEW.issue_date IS DISTINCT FROM OLD.issue_date
      OR NEW.supply_date IS DISTINCT FROM OLD.supply_date
      OR NEW.due_date IS DISTINCT FROM OLD.due_date
      OR NEW.currency <> OLD.currency
      OR NEW.exchange_rate IS DISTINCT FROM OLD.exchange_rate
      OR NEW.net_total <> OLD.net_total OR NEW.vat_total <> OLD.vat_total
      OR NEW.gross_total <> OLD.gross_total OR NEW.facts <> OLD.facts
      OR NEW.lines <> OLD.lines
      OR NEW.po_reference IS DISTINCT FROM OLD.po_reference
      OR NEW.file_id IS DISTINCT FROM OLD.file_id
      OR NEW.file_sha256 IS DISTINCT FROM OLD.file_sha256
      OR NEW.preceding_bill_id IS DISTINCT FROM OLD.preceding_bill_id) THEN
    RAISE EXCEPTION 'a submitted bill is frozen: return it to edit';
  END IF;
  IF OLD.status <> 'draft' AND NEW.status <> 'draft' AND (
      NEW.content_hash IS DISTINCT FROM OLD.content_hash
      OR NEW.submitted_by IS DISTINCT FROM OLD.submitted_by
      OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at) THEN
    RAISE EXCEPTION 'a submitted bill keeps what its sign-off binds to';
  END IF;
  IF OLD.status = 'draft' AND NEW.status = 'draft' THEN
    RETURN NEW;
  END IF;
  IF OLD.status = 'draft' AND NEW.status = 'submitted' THEN
    IF NEW.supplier_id <> OLD.supplier_id
      OR NEW.gross_total <> OLD.gross_total
      OR NEW.number IS DISTINCT FROM OLD.number THEN
      RAISE EXCEPTION 'submit does not change the content';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.status = 'submitted' AND NEW.status IN ('signed-off',
    'declined') THEN
    RETURN NEW;
  END IF;
  IF OLD.status = 'submitted' AND NEW.status = 'draft' THEN
    RETURN NEW;
  END IF;
  IF OLD.status = 'signed-off' AND NEW.status = 'booked' THEN
    RETURN NEW;
  END IF;
  IF OLD.status = 'booked' AND NEW.status = 'reversed' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'a bill cannot move from % to %', OLD.status,
    NEW.status;
END
$$;
