-- The send of a pay run's issued file through the company's payment
-- channel (LEDGER 24cb). One row per run, ever: the primary key is the
-- rule "a second send for the same run is refused" and is also what
-- stops two requests racing. Insert-only: no recall, no edit (24az).
--
-- No name, account number, secret or per-line amount is kept here. The
-- lines are read back from the sealed file of `file_id` when the status
-- is asked for, and the stored hash proves the file is the one sent.
-- `setting` is the channel setting as it stood at the send (the channel
-- kind, its display name and, for the demo channel, the lines it
-- returns), so a later change of channel never rewrites the past.

CREATE TABLE payment_submissions (
  company_id uuid NOT NULL REFERENCES companies (id),
  pay_run_id uuid NOT NULL,
  file_id uuid NOT NULL REFERENCES sif_files (id),
  channel text NOT NULL CHECK (channel IN ('file-download',
    'email-to-branch', 'sandbox', 'host-to-host')),
  simulated boolean NOT NULL,
  setting jsonb NOT NULL CHECK (jsonb_typeof(setting) = 'object'),
  reference text NOT NULL CHECK (length(reference) BETWEEN 2 AND 80),
  state text NOT NULL CHECK (state IN ('recorded', 'queued', 'accepted')),
  file_hash text NOT NULL CHECK (file_hash ~ '^[0-9a-f]{64}$'),
  line_count integer NOT NULL CHECK (line_count >= 0),
  total bigint NOT NULL CHECK (total >= 0),
  submitted_by uuid NOT NULL,
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, pay_run_id),
  FOREIGN KEY (company_id, pay_run_id) REFERENCES pay_runs (company_id, id)
);

ALTER TABLE payment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_submissions FORCE ROW LEVEL SECURITY;

CREATE POLICY payment_submissions_tenant ON payment_submissions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON payment_submissions TO payroll_app;
