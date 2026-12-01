-- Support seats name the support identity they are for (security review,
-- support finding A). A request under a seat is served only to the account
-- whose email matches support_email. Seats granted before this migration
-- have no holder (NULL): no account matches them, so they open nothing.
ALTER TABLE security_support_seats ADD COLUMN support_name text;
ALTER TABLE security_support_seats ADD COLUMN support_email text;
