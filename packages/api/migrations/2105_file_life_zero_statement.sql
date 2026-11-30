-- A file whose every line came back paid nothing: its statement match
-- records a debit of zero (no clearing is posted). 2103 allowed only a
-- debit of one fils or more. Nothing else changes.
ALTER TABLE file_life_steps
  DROP CONSTRAINT file_life_steps_statement_fils_check;
ALTER TABLE file_life_steps
  ADD CONSTRAINT file_life_steps_statement_fils_check
  CHECK (statement_fils >= 0);
