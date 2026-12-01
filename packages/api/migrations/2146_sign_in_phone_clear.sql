-- IT clears a member's sign-in phone. The clear route overwrites the sealed
-- number with NULL, so no copy of the number is kept; a NULL number reads
-- as no phone. This relaxes NOT NULL on that one column and deletes no data.
ALTER TABLE security_sign_in_phones ALTER COLUMN phone_enc DROP NOT NULL;
