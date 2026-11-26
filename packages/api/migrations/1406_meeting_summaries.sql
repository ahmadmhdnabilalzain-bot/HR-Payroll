-- Plan 14: quote-anchored notes and proposed action items. Every text
-- is sealed with the company key; items are proposals until a person
-- confirms one (Ruling 16), and a confirmed item points at its task.

CREATE TABLE meeting_summaries (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  meeting_id uuid NOT NULL REFERENCES meetings (id),
  transcript_id uuid NOT NULL UNIQUE REFERENCES meeting_transcripts (id),
  status text NOT NULL CHECK (status IN ('queued', 'running', 'done',
    'failed', 'erasing', 'purged')),
  provider text NOT NULL,
  model text,
  points_enc text,
  rejected_count integer NOT NULL DEFAULT 0,
  flags text[] NOT NULL DEFAULT '{}',
  attempts integer NOT NULL DEFAULT 0,
  lease_until timestamptz,
  created_by uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  completed_at timestamptz,
  erase_requested_at timestamptz,
  purged_at timestamptz
);
CREATE INDEX meeting_summaries_meeting
  ON meeting_summaries (company_id, meeting_id, created_at);

CREATE TABLE meeting_action_items (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  meeting_id uuid NOT NULL REFERENCES meetings (id),
  summary_id uuid NOT NULL REFERENCES meeting_summaries (id),
  status text NOT NULL CHECK (status IN ('proposed', 'confirmed',
    'rejected', 'purged')),
  text_enc text,
  quote_enc text,
  segment_text_enc text,
  segment_from integer NOT NULL CHECK (segment_from >= 0),
  segment_to integer NOT NULL CHECK (segment_to >= segment_from),
  start_ms integer NOT NULL,
  end_ms integer NOT NULL,
  speaker_labels text[] NOT NULL DEFAULT '{}',
  suggested_assignee_enc text,
  suggested_due_enc text,
  assignee_user_id uuid REFERENCES users (id),
  due_date date,
  task_id uuid UNIQUE REFERENCES tasks (id),
  decided_by uuid REFERENCES users (id),
  decided_at timestamptz,
  edited boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL,
  purged_at timestamptz
);
CREATE INDEX meeting_action_items_summary
  ON meeting_action_items (company_id, summary_id, segment_from);

ALTER TABLE meeting_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_summaries FORCE ROW LEVEL SECURITY;
ALTER TABLE meeting_action_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_action_items FORCE ROW LEVEL SECURITY;

CREATE POLICY meeting_summaries_tenant ON meeting_summaries
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY meeting_action_items_tenant ON meeting_action_items
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON meeting_summaries, meeting_action_items
  TO payroll_app;
