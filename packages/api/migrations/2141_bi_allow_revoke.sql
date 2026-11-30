-- BI feed (REP-020), ruling 24ak: records are never deleted, so the
-- per-client dataset allow-list drops its DELETE grant. A dataset taken
-- off a key's list is marked revoked (who and when), and putting it back
-- clears the mark. Only rows with no revoked_at count as allowed.

ALTER TABLE bi_dataset_allow
  ADD COLUMN revoked_at timestamptz,
  ADD COLUMN revoked_by uuid REFERENCES users (id);

REVOKE DELETE ON bi_dataset_allow FROM payroll_app;
GRANT UPDATE (revoked_at, revoked_by) ON bi_dataset_allow TO payroll_app;
