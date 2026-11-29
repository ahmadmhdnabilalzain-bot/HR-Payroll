-- Security review 3: a delay on wrong codes that holds from every
-- address. Counted only after the password was right, so a stranger
-- who does not know the password cannot cause it. It is a bounded
-- delay (see auth/login.ts), never a lock-out of the account.
--   totp_failures      wrong codes counted; forgotten after a quiet hour
--   totp_delay_until   no code is looked at before this time
--   totp_failed_at     the last counted attempt (for the quiet hour)
--   totp_trusted_nets  one-way keys of the last networks a code
--                      sign-in succeeded from: they may pass an active
--                      delay, under their own cap (totp_trusted_failures)
ALTER TABLE users
  ADD COLUMN totp_failures integer NOT NULL DEFAULT 0,
  ADD COLUMN totp_delay_until timestamptz,
  ADD COLUMN totp_failed_at timestamptz,
  ADD COLUMN totp_trusted_nets text[] NOT NULL DEFAULT '{}',
  ADD COLUMN totp_trusted_failures integer NOT NULL DEFAULT 0;
