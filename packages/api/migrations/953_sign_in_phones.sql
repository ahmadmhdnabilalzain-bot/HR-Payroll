-- B1 security controls: the sign-in phone of a person, per company. The
-- phone is sealed with the master key (phone_enc holds the sealed value,
-- never the number), so a database read shows no number.

CREATE TABLE security_sign_in_phones (
  company_id uuid NOT NULL REFERENCES companies (id),
  user_id uuid NOT NULL,
  phone_enc text NOT NULL,
  updated_by text,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, user_id)
);

ALTER TABLE security_sign_in_phones ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_sign_in_phones FORCE ROW LEVEL SECURITY;

CREATE POLICY security_sign_in_phones_tenant ON security_sign_in_phones
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON security_sign_in_phones TO payroll_app;
