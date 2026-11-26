-- Plan 12: one received e-invoice per purchase document. A purchase
-- matched to (or created from) one inbound invoice cannot be linked to
-- another; the service checks first and this index is the backstop.

CREATE UNIQUE INDEX einvoices_inbound_document ON einvoices
  (company_id, vat_document_id)
  WHERE direction = 'inbound' AND match_status IN ('matched', 'created');
