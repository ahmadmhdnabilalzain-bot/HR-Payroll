-- The webhook outcome "approved" was renamed to "signed-off" (the words a
-- user reads). Stored events that carry the old outcome are rewritten to
-- the new one. Rows without the old value are not touched. Data only: no
-- column, index or constraint changes, so the change is additive.

UPDATE webhook_events
SET outcome = 'signed-off'
WHERE outcome = 'approved';
