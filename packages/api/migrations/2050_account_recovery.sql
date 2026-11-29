-- Account recovery: password reset tokens and one-time recovery codes
-- for the second step. Both tables belong to a person, not a company,
-- so they are global like `users` and `sessions` (no company, no row
-- level security). Only SHA-256 digests of the secrets are stored; the
-- secrets themselves are random 256 bit values (tokens) or 40 bit
-- groups (recovery codes) shown once. Rows are kept, never deleted:
-- a spent or expired row is marked, not removed (ruling 24ak), and the
-- application role has no DELETE.
--
-- Numbers from 2050 up; 2033+ and 2040+ belong to other work.
CREATE TABLE password_resets (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  CHECK (expires_at > created_at)
);
CREATE INDEX password_resets_user ON password_resets (user_id, created_at);

CREATE TABLE mfa_recovery_codes (
  code_hash text PRIMARY KEY CHECK (code_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL,
  -- Set when the code is used, or when a newer set replaces this one.
  spent_at timestamptz,
  spent_reason text CHECK (spent_reason IN ('used', 'replaced', 'reset'))
);
CREATE INDEX mfa_recovery_codes_user ON mfa_recovery_codes (user_id);

GRANT SELECT, INSERT, UPDATE ON password_resets, mfa_recovery_codes
  TO payroll_app;
