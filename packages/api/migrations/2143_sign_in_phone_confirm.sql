-- B1 security review: a sign-in phone is the sign-in factor only once the
-- account holder confirms it from their own session. confirmed_at is set by
-- that confirmation; a number IT proposes (or changes) is NULL until then.
-- Existing rows become unconfirmed, the safe default.
ALTER TABLE security_sign_in_phones ADD COLUMN confirmed_at timestamptz;

-- The public send reads "is the mobile-code switch on for any company?"
-- before a company is known. That read runs with no tenant set, so this
-- policy lets that one question through: it shows only that an enabled row
-- exists. Tenant sessions (app.company_id set) see only their own rows, as
-- before. Policies combine by OR, so the tenant policy is unchanged.
CREATE POLICY security_sign_in_code_settings_probe
  ON security_sign_in_code_settings FOR SELECT
  USING (app_company_id() IS NULL AND enabled);
