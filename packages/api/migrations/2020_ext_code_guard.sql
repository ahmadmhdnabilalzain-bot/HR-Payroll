-- The formula guard for the client's own GL code (security review item
-- 11, LEDGER 24ai). `ext_code` goes into a file the client opens in a
-- spreadsheet, so a code that starts like a formula, or holds a control
-- character, is refused where it is stored: the same leading characters
-- the CSV writer neutralises (= + - @, their full-width forms, tab, CR,
-- LF, a space), and any control character anywhere. A blank code stays
-- allowed (it means "not mapped yet").
--
-- NOT VALID: new and changed rows are checked at once; rows already
-- stored are not scanned by this migration (no route has written one
-- yet, and a failed scan would stop a deploy). To check the old rows,
-- run VALIDATE CONSTRAINT after reading them.
ALTER TABLE ledger_ext_map ADD CONSTRAINT ledger_ext_map_ext_code_safe
  CHECK (ext_code !~ '^[\t\r\n =+@\-＝＋－＠]' AND ext_code !~ '[[:cntrl:]]')
  NOT VALID;

ALTER TABLE gl_batch_lines ADD CONSTRAINT gl_batch_lines_ext_code_safe
  CHECK (ext_code !~ '^[\t\r\n =+@\-＝＋－＠]' AND ext_code !~ '[[:cntrl:]]')
  NOT VALID;
