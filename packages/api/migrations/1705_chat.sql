-- Plan 17 Task 6: team chat. Message bodies and report snapshots are
-- encrypted with the company key; the event log carries ids only.

CREATE TABLE chat_channels (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  kind text NOT NULL CHECK (kind IN ('public', 'private', 'dm')),
  name text,
  topic text,
  dm_key text,
  archived boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (company_id, name),
  UNIQUE (company_id, dm_key),
  UNIQUE (company_id, id)
);

CREATE TABLE chat_members (
  company_id uuid NOT NULL REFERENCES companies (id),
  channel_id uuid NOT NULL,
  user_id uuid NOT NULL,
  joined_at timestamptz NOT NULL,
  -- Leaving marks the row (payroll_app has no DELETE grant).
  left_at timestamptz,
  PRIMARY KEY (channel_id, user_id),
  FOREIGN KEY (company_id, channel_id) REFERENCES chat_channels (company_id, id)
);

CREATE TABLE chat_messages (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  channel_id uuid NOT NULL,
  seq bigint NOT NULL,
  author_user_id uuid NOT NULL,
  client_id text NOT NULL,
  body_enc text,
  state text NOT NULL CHECK (state IN ('visible', 'edited', 'deleted',
    'hidden', 'purged')),
  mentions uuid[] NOT NULL DEFAULT '{}',
  files jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL,
  edited_at timestamptz,
  purged_at timestamptz,
  UNIQUE (channel_id, author_user_id, client_id),
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, channel_id) REFERENCES chat_channels (company_id, id)
);
CREATE INDEX chat_messages_channel ON chat_messages (company_id,
  channel_id, seq);

CREATE TABLE chat_events (
  company_id uuid NOT NULL REFERENCES companies (id),
  seq bigint NOT NULL,
  channel_id uuid NOT NULL,
  type text NOT NULL,
  message_id uuid,
  at timestamptz NOT NULL,
  PRIMARY KEY (company_id, seq)
);

CREATE TABLE chat_heads (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  seq bigint NOT NULL
);

CREATE TABLE chat_reports (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  message_id uuid NOT NULL,
  channel_id uuid NOT NULL,
  reported_by uuid NOT NULL,
  reason text NOT NULL,
  snapshot_enc text,
  status text NOT NULL CHECK (status IN ('open', 'hidden', 'dismissed')),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL,
  FOREIGN KEY (company_id, message_id) REFERENCES chat_messages (company_id, id)
);

CREATE TABLE chat_settings (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  version integer NOT NULL,
  body jsonb NOT NULL
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['chat_channels', 'chat_members',
    'chat_messages', 'chat_events', 'chat_heads', 'chat_reports',
    'chat_settings']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (company_id = '
      'app_company_id()) WITH CHECK (company_id = app_company_id())',
      t || '_tenant', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON %I TO payroll_app', t);
  END LOOP;
  -- The retention job lists companies with a retention period (ids only)
  -- through the function below, run as this (RLS-forced) owner.
  EXECUTE format('CREATE POLICY chat_settings_job_scan ON chat_settings
    FOR SELECT USING (app_company_id() IS NULL AND current_user = %L)',
    current_user);
END
$$;

CREATE FUNCTION chat_retention_companies()
  RETURNS TABLE (company_id uuid)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path FROM CURRENT
  AS $$
    SELECT s.company_id FROM chat_settings s
    WHERE s.body ->> 'retentionDays' IS NOT NULL
      AND app_company_id() IS NULL
    ORDER BY s.company_id
  $$;
REVOKE ALL ON FUNCTION chat_retention_companies() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION chat_retention_companies() TO payroll_app;
