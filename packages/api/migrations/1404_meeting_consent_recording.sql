-- Plan 14: consent records (append only: the current state is the
-- latest row per person and purpose) and audio recordings.

CREATE TABLE meeting_consents (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  meeting_id uuid NOT NULL REFERENCES meetings (id),
  user_id uuid NOT NULL REFERENCES users (id),
  purpose text NOT NULL CHECK (purpose IN ('record', 'transcribe',
    'summarise')),
  action text NOT NULL CHECK (action IN ('granted', 'withdrawn')),
  notice_version text NOT NULL,
  notice_hash text NOT NULL CHECK (notice_hash ~ '^[0-9a-f]{64}$'),
  at timestamptz NOT NULL,
  seq bigserial NOT NULL
);
CREATE INDEX meeting_consents_meeting
  ON meeting_consents (company_id, meeting_id, user_id, purpose, seq);

CREATE TABLE meeting_recordings (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  meeting_id uuid NOT NULL REFERENCES meetings (id),
  provider text NOT NULL,
  provider_recording_id text,
  status text NOT NULL CHECK (status IN ('starting', 'active', 'stopping',
    'stored', 'failed', 'erasing', 'purged')),
  started_by uuid NOT NULL REFERENCES users (id),
  started_at timestamptz NOT NULL,
  stopped_at timestamptz,
  stop_reason text CHECK (stop_reason IN ('host', 'consent-withdrawn',
    'meeting-ended', 'provider')),
  participant_user_ids uuid[] NOT NULL,
  blob_key text,
  content_type text CHECK (content_type IN ('audio/ogg', 'audio/mp4')),
  bytes integer,
  sha256 text,
  duration_seconds integer,
  attempts integer NOT NULL DEFAULT 0,
  lease_until timestamptz,
  provider_deleted_at timestamptz,
  erase_requested_at timestamptz,
  purged_at timestamptz
);
CREATE INDEX meeting_recordings_meeting
  ON meeting_recordings (company_id, meeting_id, started_at);
-- At most one recording starting or running per meeting.
CREATE UNIQUE INDEX meeting_recordings_one_active
  ON meeting_recordings (meeting_id)
  WHERE status IN ('starting', 'active');

ALTER TABLE meeting_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_consents FORCE ROW LEVEL SECURITY;
ALTER TABLE meeting_recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_recordings FORCE ROW LEVEL SECURITY;

CREATE POLICY meeting_consents_tenant ON meeting_consents
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY meeting_recordings_tenant ON meeting_recordings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON meeting_consents TO payroll_app;
GRANT USAGE ON SEQUENCE meeting_consents_seq_seq TO payroll_app;
GRANT SELECT, INSERT, UPDATE ON meeting_recordings TO payroll_app;

-- Meeting jobs (main.ts jobs) visit every company that has meetings,
-- each in its own tenant transaction. The list is read through this
-- function and a scan policy keyed to the owner role (Plan 13's
-- pattern); payroll_app never matches the policy itself.
DO $$
BEGIN
  EXECUTE format('CREATE POLICY meetings_job_scan ON meetings
    FOR SELECT USING (app_company_id() IS NULL AND current_user = %L)',
    current_user);
END
$$;

CREATE FUNCTION meeting_job_companies()
  RETURNS TABLE (company_id uuid)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path FROM CURRENT
  AS $$
    SELECT DISTINCT m.company_id FROM meetings m ORDER BY m.company_id
  $$;
REVOKE ALL ON FUNCTION meeting_job_companies() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION meeting_job_companies() TO payroll_app;
