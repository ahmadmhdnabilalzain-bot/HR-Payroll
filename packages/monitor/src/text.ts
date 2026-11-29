/**
 * Text scrubbing for error messages. Pure, no imports, runs in the
 * browser and in Node.
 *
 * A message may carry a value the code put into it: an amount, an IBAN,
 * an Emirates ID, a phone number, an email, a token, a name. Text has no
 * type, so the rule fails closed: every shape below is replaced, and a
 * quoted string is replaced whole. Known limit (written in the runbook):
 * a bare lower-case first name with no quotes beside it cannot be
 * recognised. The event builder in event.ts never copies free-form
 * fields at all, so this limit only touches the message text.
 */

const D = "\\p{Nd}";
const CUR = "(?:AED|\\u062f\\.\\u0625|\\u062f\\u0631\\u0647\\u0645|" +
  "dirhams?|dhs?)";
const GAP = "[\\s\\u00a0\\u202f]*";
const SEP = "[.,\\u066b\\u066c \\u00a0\\u202f]";

const EMAIL = /[^\s@<>()"'`,;]+@[^\s@<>()"'`,;]+\.[^\s@<>()"'`,;]+/gu;
const URL = /\b(?:https?|wss?|ftp):\/\/[^\s"'`<>)]+/giu;
const JWT = /\beyJ[\w-]+\.[\w-]+\.[\w-]*/gu;
const AUTH = /\b(?:Bearer|Basic|Token)\s+[^\s"'`]+/giu;
const KEYED = new RegExp(
  "\\b(password|passwd|pwd|secret|token|api[_-]?key|authorization|" +
  "cookie|session|otp|pin)\\b(\\s*[:=]\\s*)[^\\s\"'`,;&]+", "giu");
const PREFIXED =
  /\b(?:hrk|sk|pk|rk|whsec|ghp|gho|xox[a-z]|glc?pat)[_-]\w{6,}/giu;
const UUID =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/giu;
const IBAN = /\b[A-Za-z]{2}\p{Nd}{2}(?:[ -]?[A-Za-z0-9]){11,30}\b/gu;
const LONG_TOKEN = /[A-Za-z0-9_+/=-]{20,}/gu;
const HEX = /\b[0-9a-f]{12,}\b/giu;
const AMOUNT = new RegExp(
  `${CUR}${GAP}[+\\u2212-]?${D}[${D}.,\\u066b\\u066c \\u00a0\\u202f]*|` +
  `${D}[${D}.,\\u066b\\u066c \\u00a0\\u202f]*${GAP}${CUR}\\b`, "giu");
const NUMBER = new RegExp(`${D}+(?:${SEP}?${D}+)*`, "gu");
const SAFE_PROP = /\b(reading|setting|deleting) '([A-Za-z_$][\w$]{0,40})'/gu;
const QUOTED = /"[^"\n]*"|'[^'\n]*'|`[^`\n]*`|“[^”\n]*”/gu;
const ARABIC = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]+/gu;
const NAME = new RegExp(
  "\\b\\p{Lu}\\p{Ll}{1,24}(?:\\s+(?:(?:al|el|bin|bint|abu|ibn|van|de)" +
  "\\s+)?\\p{Lu}\\p{Ll}{1,24}){1,4}\\b", "gu");

/** Words that start a sentence in our own messages, never names. */
const NOT_NAMES = new Set(["Error", "TypeError", "RangeError", "Cannot",
  "Unexpected", "Failed", "Invalid", "Unhandled", "Network", "Request",
  "Internal", "Something", "Not", "The", "Missing"]);

const digitCount = (s: string): number =>
  (s.match(/\p{Nd}/gu) ?? []).length;

/** Digits beside any separator, or three or more digits, are figures. */
function maskNumber(tok: string): string {
  const hasSep = /\p{Nd}[.,٫٬   ]\p{Nd}/u.test(tok);
  return hasSep || digitCount(tok) >= 3 ? "<num>" : tok;
}

function maskName(tok: string): string {
  const first = tok.split(/\s+/u)[0] ?? "";
  return NOT_NAMES.has(first) ? tok : "<name>";
}

/**
 * A message with every value replaced. `extra` runs first (the web app
 * passes its own amount masker, `maskMoney`).
 */
export function scrubText(
  input: string,
  extra: readonly ((s: string) => string)[] = [],
): string {
  let s = input.length > 2000 ? input.slice(0, 2000) : input;
  for (const f of extra) s = f(s);
  s = s.replace(EMAIL, "<email>").replace(URL, "<url>")
    .replace(JWT, "<token>").replace(AUTH, "<token>")
    .replace(KEYED, "$1$2<redacted>").replace(PREFIXED, "<token>")
    .replace(UUID, "<id>")
    .replace(IBAN, (m) => digitCount(m) >= 4 ? "<iban>" : m)
    .replace(AMOUNT, "<amount>")
    .replace(LONG_TOKEN, (m) => /\p{Nd}/u.test(m) ? "<token>" : m)
    .replace(HEX, "<token>");
  const keep: string[] = [];
  s = s.replace(SAFE_PROP, (_m, verb: string, name: string) => {
    keep.push(`${verb} '${name}'`);
    return `\u0000${keep.length - 1}\u0000`;
  });
  s = s.replace(QUOTED, "<str>").replace(ARABIC, "<text>")
    .replace(NAME, maskName).replace(NUMBER, maskNumber);
  return s.replace(/\u0000(\d+)\u0000/gu, (_m, i: string) =>
    keep[Number(i)] ?? "");
}
