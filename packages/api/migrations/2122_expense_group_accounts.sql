-- Per-group expense accounts (LEDGER 24bn residual). The shipped
-- categories sit in seven groups (engine `EXPENSE_GROUPS`); a company
-- may name one open expense account per group, and every category of the
-- group with no override of its own then posts there. No row, or a row
-- with no account, leaves each category on the account the map starts it
-- on. The row is the current choice only: who set it and when are here,
-- the history is the audit trail. A claim already signed off keeps the
-- account it was queued with (the account is sealed in its event).
CREATE TABLE expense_group_accounts (
  company_id uuid NOT NULL REFERENCES companies (id),
  entity_id uuid NOT NULL,
  group_code text NOT NULL CHECK (group_code ~ '^[a-z][a-z0-9-]{0,31}$'),
  account_code text CHECK (account_code ~ '^[0-9]{4}$'),
  set_by uuid NOT NULL,
  set_at timestamptz NOT NULL,
  PRIMARY KEY (company_id, entity_id, group_code),
  FOREIGN KEY (company_id, entity_id)
    REFERENCES ledger_entities (company_id, id),
  FOREIGN KEY (company_id, entity_id, account_code)
    REFERENCES ledger_accounts (company_id, entity_id, code)
);

ALTER TABLE expense_group_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_group_accounts FORCE ROW LEVEL SECURITY;
CREATE POLICY expense_group_accounts_tenant ON expense_group_accounts
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT ON expense_group_accounts TO payroll_app;
GRANT UPDATE (account_code, set_by, set_at) ON expense_group_accounts
  TO payroll_app;
