-- Security review, sign-in codes (finding 3). Migration 2145 added a probe
-- policy that let any session with no tenant set read every column of every
-- enabled row, so it listed the company_id of each company with sign-in codes
-- on. The public send only needs "is it on for any company", so the probe
-- policy is dropped and that one answer comes from a function instead.
DROP POLICY security_sign_in_code_settings_probe
  ON security_sign_in_code_settings;

-- The function runs as the table owner, and FORCE RLS applies to the owner
-- too. This policy is the owner's own read, so the function can see the
-- flag. It names the migration owner (TO CURRENT_USER), not payroll_app, so
-- the application role still sees only its own company's rows, through the
-- tenant policy. The null-tenant clause matches the function, which clears
-- the tenant setting before it reads.
CREATE POLICY security_sign_in_code_settings_owner
  ON security_sign_in_code_settings FOR SELECT TO CURRENT_USER
  USING (app_company_id() IS NULL AND enabled);

-- Returns only whether any company has the sign-in code switch on. The tenant
-- setting is cleared while it reads, and restored before it returns (the same
-- pattern as replace_whatsapp_phone). It is granted to the application role
-- alone, and the search_path is pinned.
CREATE FUNCTION sign_in_code_on_anywhere() RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path FROM CURRENT
  AS $$
  DECLARE
    prev text := coalesce(current_setting('app.company_id', true), '');
    found boolean;
  BEGIN
    PERFORM set_config('app.company_id', '', true);
    SELECT EXISTS (SELECT 1 FROM security_sign_in_code_settings
                   WHERE enabled) INTO found;
    PERFORM set_config('app.company_id', prev, true);
    RETURN found;
  END
  $$;

REVOKE ALL ON FUNCTION sign_in_code_on_anywhere() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION sign_in_code_on_anywhere() TO payroll_app;
