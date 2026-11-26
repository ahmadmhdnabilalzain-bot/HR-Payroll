-- Plan 14: machine transcripts of stored recordings. Segments are
-- sealed with the company key (AAD
-- <company>:meeting_transcripts:segments:<id>); speakers are labels
-- until the organiser maps them (Ruling 14).

CREATE TABLE meeting_transcripts (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  meeting_id uuid NOT NULL REFERENCES meetings (id),
  recording_id uuid NOT NULL UNIQUE REFERENCES meeting_recordings (id),
  status text NOT NULL CHECK (status IN ('queued', 'running', 'done',
    'failed', 'erasing', 'purged')),
  provider text NOT NULL,
  segments_enc text,
  speaker_map jsonb NOT NULL DEFAULT '{}',
  attempts integer NOT NULL DEFAULT 0,
  lease_until timestamptz,
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  completed_at timestamptz,
  erase_requested_at timestamptz,
  purged_at timestamptz
);
CREATE INDEX meeting_transcripts_meeting
  ON meeting_transcripts (company_id, meeting_id, created_at);

ALTER TABLE meeting_transcripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_transcripts FORCE ROW LEVEL SECURITY;

CREATE POLICY meeting_transcripts_tenant ON meeting_transcripts
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON meeting_transcripts TO payroll_app;
