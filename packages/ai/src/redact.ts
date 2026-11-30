import type { RedactedText, RedactionCounts, RedactionKind } from "./types";
import { replaceAmounts } from "./mask";

/** The longest question the guard lets through (characters). */
export const MAX_QUESTION_LENGTH = 500;

const KINDS: readonly RedactionKind[] = ["email", "phone", "emirates-id",
  "iban", "card", "passport", "long-number", "amount"];

export function emptyCounts(): Record<RedactionKind, number> {
  return { email: 0, phone: 0, "emirates-id": 0, iban: 0, card: 0,
    passport: 0, "long-number": 0, amount: 0 };
}

const ND = "\\p{Nd}";
const NOT_ND_BEFORE = `(?<!${ND})`;
const NOT_ND_AFTER = `(?!${ND})`;
const nd = (s: string): number => (s.match(/\p{Nd}/gu) ?? []).length;

interface Rule {
  kind: RedactionKind;
  re: RegExp;
  token: string;
  ok?: (m: string) => boolean;
}

const RULES: readonly Rule[] = [
  { kind: "email", token: "[email]",
    re: /[\p{L}\p{Nd}._%+-]+@[\p{L}\p{Nd}-]+(?:\.[\p{L}\p{Nd}-]+)+/gu },
  { kind: "iban", token: "[iban]",
    re: new RegExp(`(?<![\\p{L}${ND}])AE${ND}{2}(?: ?${ND}){19}` +
      NOT_ND_AFTER, "gu") },
  { kind: "iban", token: "[iban]",
    re: new RegExp("(?<![\\p{L}\\p{Nd}])[A-Z]{2}\\d{2}(?: ?[A-Z0-9]{4})" +
      "{3,7}(?: ?[A-Z0-9]{1,3})?(?![\\p{L}\\p{Nd}])", "gu"),
    ok: (m) => { const c = m.replace(/ /g, "");
      return c.length >= 15 && c.length <= 34 && nd(c) >= 8; } },
  { kind: "emirates-id", token: "[emirates-id]",
    re: new RegExp(`${NOT_ND_BEFORE}[7٧][8٨][4٤][ -]?` +
      `${ND}{4}[ -]?${ND}{7}[ -]?${ND}${NOT_ND_AFTER}`, "gu") },
  { kind: "phone", token: "[phone]",
    re: new RegExp(`(?<![\\p{L}${ND}])(?:\\+|00)${ND}(?:[ .-]?${ND})` +
      `{8,13}${NOT_ND_AFTER}`, "gu") },
  { kind: "card", token: "[card]",
    re: new RegExp(`${NOT_ND_BEFORE}${ND}(?:[ -]?${ND}){12,18}` +
      NOT_ND_AFTER, "gu"),
    ok: (m) => nd(m) >= 13 && nd(m) <= 19 },
  { kind: "phone", token: "[phone]",
    re: new RegExp(`${NOT_ND_BEFORE}[0٠]${ND}(?:[ -]?${ND}){7,8}` +
      NOT_ND_AFTER, "gu") },
  { kind: "passport", token: "[passport]",
    re: new RegExp(`(?<![\\p{L}${ND}])[A-Za-z]{1,2}${ND}{6,9}` +
      NOT_ND_AFTER, "gu") },
  { kind: "long-number", token: "[number]",
    re: new RegExp(`${NOT_ND_BEFORE}${ND}{9,}${NOT_ND_AFTER}`, "gu") },
];

function scan(text: string, amounts: boolean): { text: string;
  counts: Record<RedactionKind, number>; total: number } {
  const counts = emptyCounts();
  let out = text;
  for (const r of RULES) {
    out = out.replace(r.re, (m) => {
      if (r.ok && !r.ok(m)) return m;
      counts[r.kind] += 1;
      return r.token;
    });
  }
  if (amounts) {
    out = replaceAmounts(out, () => {
      counts.amount += 1;
      return "[amount]";
    });
  }
  const total = KINDS.reduce((n, k) => n + counts[k], 0);
  return { text: out, counts, total };
}

/**
 * Take personal identifiers and money out of a question before any
 * provider sees it. Pure and deterministic; never throws; the result
 * holds fixed tokens only, so nothing personal reaches an error.
 */
export function redact(text: string): { text: RedactedText;
  counts: RedactionCounts; total: number } {
  const r = scan(text, true);
  return { text: r.text as RedactedText, counts: r.counts, total: r.total };
}

/** Identifiers only (no amounts): the guard runs this over an answer. */
export function redactIdentifiers(text: string): { text: string;
  counts: RedactionCounts; total: number } {
  return scan(text, false);
}
