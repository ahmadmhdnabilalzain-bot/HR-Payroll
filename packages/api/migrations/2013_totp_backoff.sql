-- Security review 3: a delay on wrong codes that holds from every
-- address. Counted only after the password was right, so a stranger
-- who does not know the password cannot cause it. It is a bounded
-- delay (see auth/login.ts), never a lock-out of the account.
ALTER TABLE users
  ADD COLUMN totp_failures integer NOT NULL DEFAULT 0,
  ADD COLUMN totp_delay_until timestamptz;
