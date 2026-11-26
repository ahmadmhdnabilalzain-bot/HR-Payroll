-- Plan 14: meetings and their participants. The title is sealed with
-- the company key (AAD <company>:meetings:title:<id>). Nothing is
-- deleted: a removed participant is a status (no DELETE grant).

CREATE TABLE meetings (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  organiser_user_id uuid NOT NULL REFERENCES users (id),
  title_enc text NOT NULL,
  starts_at timestamptz NOT NULL,
  duration_minutes integer NOT NULL
    CHECK (duration_minutes BETWEEN 15 AND 480),
  status text NOT NULL
    CHECK (status IN ('scheduled', 'live', 'ended', 'cancelled')),
  recording_mode text NOT NULL CHECK (recording_mode IN ('off',
    'with-consent')),
  lobby boolean NOT NULL,
  locked boolean NOT NULL DEFAULT false,
  sequence integer NOT NULL DEFAULT 0 CHECK (sequence >= 0),
  room_name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL,
  ended_at timestamptz
);
CREATE INDEX meetings_company_start ON meetings (company_id, starts_at);

CREATE TABLE meeting_participants (
  company_id uuid NOT NULL REFERENCES companies (id),
  meeting_id uuid NOT NULL REFERENCES meetings (id),
  user_id uuid NOT NULL REFERENCES users (id),
  role text NOT NULL CHECK (role IN ('host', 'cohost', 'participant')),
  status text NOT NULL CHECK (status IN ('invited', 'waiting', 'admitted',
    'denied', 'removed', 'left')),
  waiting_since timestamptz,
  admitted_at timestamptz,
  left_at timestamptz,
  PRIMARY KEY (meeting_id, user_id)
);
CREATE INDEX meeting_participants_user
  ON meeting_participants (company_id, user_id);

ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetings FORCE ROW LEVEL SECURITY;
ALTER TABLE meeting_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_participants FORCE ROW LEVEL SECURITY;

CREATE POLICY meetings_tenant ON meetings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY meeting_participants_tenant ON meeting_participants
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON meetings, meeting_participants
  TO payroll_app;
