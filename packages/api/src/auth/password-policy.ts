import { ApiError } from "../http/errors";

/**
 * The password rule (LEDGER 24br): at least 12 characters (the contract
 * schemas enforce this at the edge), not on a short list of passwords
 * everyone tries first, and not made of the person's own email or
 * name. No composition rules (no "one capital and one symbol"): they
 * push people to predictable patterns and add nothing here.
 *
 * Checked at signup, invite acceptance, password change and reset. Not
 * at sign-in: an older password must still be accepted there.
 */

/**
 * Passwords people choose most, at 12 characters or more (a shorter
 * one is already refused by length). Compared after the text is
 * lower-cased and spaces, dashes, dots and underscores are removed.
 * A short list on purpose; it catches the first guesses, not all of
 * them.
 */
const COMMON = new Set([
  "password1234", "password12345", "password123456", "passwordpassword",
  "qwertyuiop12", "qwertyuiopas", "qwertyuiop123", "qwertyuiopasdf",
  "qwertyuiopasdfghjkl", "qwerty123456", "qwertyabc123", "1qaz2wsx3edc",
  "1q2w3e4r5t6y", "123456789012", "1234567890123", "12345678901234",
  "123456789abc", "abcdefghijkl", "abcd12345678", "0123456789ab",
  "111111111111", "000000000000", "aaaaaaaaaaaa", "123123123123",
  "iloveyou1234", "iloveyouiloveyou", "letmein12345", "welcome12345",
  "welcomewelcome", "administrator", "administrator1", "administrator123",
  "adminadmin123", "admin1234567", "changeme1234", "changemechangeme",
  "trustno1trustno1", "monkey123456", "dragon123456", "football1234",
  "baseball1234", "superman1234", "princess1234", "sunshine1234",
  "mypassword123", "mypassword1234", "thisismypassword", "passw0rd1234",
  "p@ssw0rd1234", "password@123", "password@1234", "pass1234word",
  "payroll12345", "payroll123456", "payrollpassword", "humanresources",
  "hrpayroll1234", "companypassword", "company123456", "dubai1234567",
  "abudhabi1234", "emirates1234", "uae123456789", "letmeinplease",
  "openthedoor1", "iamtheowner12", "secretpassword", "secret1234567",
  "defaultpassword", "temporary1234", "temppassword12", "newpassword123",
  "newpassword1234", "samplepassword", "testpassword12", "test12345678",
  "testtesttest", "asdfghjkl123", "asdfghjklqwer", "zxcvbnm12345",
  "zxcvbnmasdfg", "qazwsxedc123", "qweasdzxc123", "qweqweqweqwe",
  "abc123abc123", "abcabcabcabc", "passwordqwerty", "qwertypassword",
  "1234qwer1234", "q1w2e3r4t5y6", "q1w2e3r4t5y6u7",
]);

/** Lower case, with the separators people add for show removed. */
const squash = (s: string) =>
  s.normalize("NFKC").toLowerCase().replace(/[\s._\-]+/g, "");

export interface PasswordContext {
  email?: string | null;
  displayName?: string | null;
}

/** A word of the own details, at least this long, must not appear. */
const OWN_MIN = 5;

/**
 * Why a password is refused, or null. The reasons are for logs and
 * tests; the answer to the caller never says which rule failed beyond
 * the one code.
 */
export function passwordProblem(password: string, who: PasswordContext = {})
  : "length" | "common" | "own-details" | null {
  const p = squash(password);
  if (password.normalize("NFKC").length < 12) return "length";
  if (COMMON.has(p)) return "common";
  // Many repeats of one or two characters ("ababababab12") are on every
  // cracking list in some form.
  if (/^(.{1,2})\1{5,}.{0,3}$/.test(p)) return "common";
  const own: string[] = [];
  if (who.email) {
    const email = squash(who.email);
    own.push(email, email.split("@")[0] ?? "");
  }
  if (who.displayName) {
    const name = squash(who.displayName);
    own.push(name);
    // Each word of the name as well (first name, surname).
    for (const w of who.displayName.normalize("NFKC").toLowerCase()
      .split(/[\s._\-]+/)) own.push(squash(w));
  }
  for (const o of own) {
    if (o.length >= OWN_MIN && p.includes(o)) return "own-details";
  }
  return null;
}

/** Throws PASSWORD_REJECTED (400) when the password is not allowed. */
export function assertPasswordAllowed(password: string,
  who: PasswordContext = {}): void {
  if (passwordProblem(password, who) !== null) {
    throw new ApiError("PASSWORD_REJECTED");
  }
}
