-- Finance slice B: document reads (spec 3.15). A reading is what the
-- reader proposed from a document, kept beside the bill drafted from
-- it: the fields with their confidence, the reader, and for a received
-- XML the file itself, sealed and immutable, with its SHA-256. Audit
-- entries name the hash, never the text.
--
-- Not in this file (cut, see the slice report): the `files` mime union
-- and page count (the XML is stored here, not in the files service),
-- `field_reviews` and `fx_rates` (no route reads them yet).

CREATE TABLE document_reads (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  source text NOT NULL CHECK (source IN ('xml', 'text-layer', 'ocr',
    'manual')),
  reader_id text NOT NULL CHECK (char_length(reader_id) BETWEEN 1 AND 60),
  reader_kind text NOT NULL CHECK (reader_kind IN ('demo', 'service',
    'xml')),
  file_id uuid,
  sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  fields jsonb NOT NULL CHECK (jsonb_typeof(fields) = 'object'),
  xml_enc text CHECK ((source = 'xml') = (xml_enc IS NOT NULL)),
  dictionary_version text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  FOREIGN KEY (company_id, file_id) REFERENCES files (company_id, id)
);
CREATE INDEX document_reads_by_hash
  ON document_reads (company_id, entity_id, sha256);
CREATE TRIGGER document_reads_append_only
  BEFORE UPDATE OR DELETE ON document_reads
  FOR EACH ROW EXECUTE FUNCTION ledger_append_only();

ALTER TABLE bills ADD FOREIGN KEY (company_id, read_id)
  REFERENCES document_reads (company_id, id);

ALTER TABLE document_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_reads FORCE ROW LEVEL SECURITY;
CREATE POLICY document_reads_tenant ON document_reads
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
GRANT SELECT, INSERT ON document_reads TO payroll_app;
