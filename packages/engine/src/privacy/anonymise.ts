import { daysInMonth, formatIsoDate, parseIsoDate } from "../dates";
import { EngineError } from "../errors";

/**
 * Removal of a person's data on request (LEDGER 24dc), when the client's
 * policy allows it. Pure: given a person's record, the client's
 * retention setting and the day, it returns the record with every
 * personal field gone and a report of what was changed, kept or removed
 * and why. Nothing here reads a clock or writes anywhere.
 *
 * What is kept: pay figures and legal records until the client's
 * retention date, and the person's audit entries always (24ak), each
 * under a stable pseudonym ("Former employee 0042"). After the
 * retention date, the same function (run again by the retention run)
 * removes the pay and legal records; the audit entries stay.
 *
 * The report holds codes, not sentences: the screen words them.
 */

export const PERSONAL_FIELDS = ["name", "nameAr", "email", "phone",
  "address", "emiratesId", "passport", "iban", "photo", "notes"] as const;
export type PersonalField = (typeof PERSONAL_FIELDS)[number];

/** A pay record kept for the retention period. Fils as text. */
export interface KeptPay {
  id: string;
  /** ISO day the pay was for (the period's last day). */
  on: string;
  label: string;
  grossFils: string;
  netFils: string;
}

/** A contract, letter or settlement the client must keep. */
export interface LegalRecord {
  id: string;
  kind: string;
  on: string;
  title: string;
}

/** A note, a comment or a health paper: removed, never kept. */
export interface FreeText {
  id: string;
  on: string;
  text: string;
}

export interface PersonAudit {
  id: string;
  at: string;
  action: string;
  summary: string;
}

export interface PersonRecord {
  id: string;
  /** Staff number, e.g. "ZB-0042"; it links the kept pay records. */
  number: string;
  personal: Record<PersonalField, string | null>;
  /** ISO; null while still employed (the request day is used). */
  leftOn: string | null;
  pay: KeptPay[];
  legal: LegalRecord[];
  health: FreeText[];
  freeText: FreeText[];
  audit: PersonAudit[];
  /** The pseudonym, once anonymised. */
  anonymisedAs: string | null;
}

/** Months after leaving, as set on the Privacy and retention page. */
export interface RetentionSetting {
  payMonths: number;
  legalMonths: number;
}

export type Handling = "anonymise" | "keep" | "remove";

export type WhyCode =
  /** A personal detail: replaced or emptied. */
  | "personal"
  /** A picture of the person: removed. */
  | "photo"
  /** Health papers: sensitive, nothing needs them kept. */
  | "sensitive"
  /** Notes and free text may name the person: removed. */
  | "free-text"
  /** Pay figures: kept until the pay retention date. */
  | "pay-retention"
  /** Contracts, letters, settlement: kept until the legal date. */
  | "legal-retention"
  /** The retention date has passed: the retention run removes it. */
  | "past-retention"
  /** The audit trail is kept (24ak), with the pseudonym. */
  | "audit-kept"
  /** The staff number links the kept records. */
  | "link";

export interface ReportLine {
  /** A personal field name, or "pay", "legal", "health", "freeText",
   * "audit", "number". */
  what: string;
  handling: Handling;
  why: WhyCode;
  count: number;
  /** ISO day it is kept until, for "keep". */
  until?: string;
}

export interface RemovalReport {
  pseudonym: string;
  /** The day the retention clock starts. */
  retainFrom: string;
  payUntil: string;
  legalUntil: string;
  lines: ReportLine[];
  /** Totals of the kept pay records (fils as text). */
  keptGrossFils: string;
  keptNetFils: string;
}

export interface AnonymiseResult {
  record: PersonRecord;
  report: RemovalReport;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** An ISO day plus whole months; the day is clamped to the month end. */
export function monthsAfterIso(iso: string, months: number): string {
  const d = parseIsoDate(iso);
  const total = d.y * 12 + (d.m - 1) + months;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return formatIsoDate({ y, m, d: Math.min(d.d, daysInMonth(y, m)) });
}

/** "0042" from "ZB-0042": the staff number's last four digits. */
export function pseudonymNumber(number: string): string {
  const digits = number.replace(/\D/g, "");
  if (digits !== "") return digits.slice(-4).padStart(4, "0");
  let h = 0;
  for (const ch of number) h = (h * 31 + ch.charCodeAt(0)) % 10000;
  return String(h).padStart(4, "0");
}

export const pseudonymOf = (number: string): string =>
  `Former employee ${pseudonymNumber(number)}`;

const escape = (t: string): string =>
  t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The texts to take out of anything kept: each personal value and
 * each word of the name of three letters or more. Longest first. */
export function secretsOf(p: PersonRecord): string[] {
  const out = new Set<string>();
  for (const f of PERSONAL_FIELDS) {
    const v = p.personal[f]?.trim();
    if (v === undefined || v.length < 3) continue;
    out.add(v);
    if (f === "name" || f === "nameAr") {
      for (const w of v.split(/\s+/)) if (w.length >= 3) out.add(w);
    }
  }
  return [...out].sort((a, b) => b.length - a.length || a.localeCompare(b));
}

/** Every secret in `text`, whatever its case, becomes the pseudonym. */
export function scrub(text: string, secrets: readonly string[],
  pseudonym: string): string {
  let t = text;
  for (const s of secrets) {
    t = t.replace(new RegExp(escape(s), "giu"), pseudonym);
  }
  return t;
}

const sum = (xs: readonly KeptPay[], k: "grossFils" | "netFils"): string =>
  xs.reduce((a, x) => a + BigInt(x[k]), 0n).toString();

function check(p: PersonRecord, r: RetentionSetting, asOf: string): void {
  if (!ISO.test(asOf)) {
    throw new EngineError("PRIVACY_BAD_DATE", "The day is not ISO.",
      { value: asOf });
  }
  parseIsoDate(asOf);
  for (const m of [r.payMonths, r.legalMonths]) {
    if (!Number.isInteger(m) || m < 0 || m > 1200) {
      throw new EngineError("PRIVACY_BAD_RETENTION",
        "A retention period is not a whole number of months.",
        { value: String(m) });
    }
  }
  if (p.id.trim() === "" || p.number.trim() === "") {
    throw new EngineError("PRIVACY_NO_ID", "The record has no id.");
  }
}

const EMPTY: Record<PersonalField, null> = Object.fromEntries(
  PERSONAL_FIELDS.map((f) => [f, null])) as Record<PersonalField, null>;

/**
 * Anonymises a person's record. Idempotent: running it on its own
 * result (same setting, same day) gives the same record.
 */
export function anonymisePerson(p: PersonRecord, r: RetentionSetting,
  asOf: string): AnonymiseResult {
  check(p, r, asOf);
  const pseudonym = p.anonymisedAs ?? pseudonymOf(p.number);
  const secrets = secretsOf(p);
  const clean = (t: string): string => scrub(t, secrets, pseudonym);
  const retainFrom = p.leftOn ?? asOf;
  const payUntil = monthsAfterIso(retainFrom, r.payMonths);
  const legalUntil = monthsAfterIso(retainFrom, r.legalMonths);
  const payKept = asOf < payUntil;
  const legalKept = asOf < legalUntil;
  const pay = payKept ? p.pay.map((x) => ({ ...x,
    label: clean(x.label) })) : [];
  const legal = legalKept ? p.legal.map((x) => ({ ...x,
    title: clean(x.title), kind: clean(x.kind) })) : [];
  const audit = p.audit.map((x) => ({ ...x, summary: clean(x.summary) }));
  const lines: ReportLine[] = [];
  for (const f of PERSONAL_FIELDS) {
    if (p.personal[f] === null) continue;
    lines.push(f === "photo"
      ? { what: f, handling: "remove", why: "photo", count: 1 }
      : { what: f, handling: "anonymise", why: "personal", count: 1 });
  }
  const many = (what: string, n: number, line: Omit<ReportLine,
    "what" | "count">): void => {
    if (n > 0) lines.push({ what, count: n, ...line });
  };
  many("health", p.health.length, { handling: "remove", why: "sensitive" });
  many("freeText", p.freeText.length, { handling: "remove",
    why: "free-text" });
  many("pay", p.pay.length, payKept
    ? { handling: "keep", why: "pay-retention", until: payUntil }
    : { handling: "remove", why: "past-retention" });
  many("legal", p.legal.length, legalKept
    ? { handling: "keep", why: "legal-retention", until: legalUntil }
    : { handling: "remove", why: "past-retention" });
  many("audit", p.audit.length, { handling: "keep", why: "audit-kept" });
  lines.push({ what: "number", handling: "keep", why: "link", count: 1 });
  const record: PersonRecord = { id: p.id, number: p.number,
    personal: { ...EMPTY }, leftOn: retainFrom, pay, legal, health: [],
    freeText: [], audit, anonymisedAs: pseudonym };
  return { record, report: { pseudonym, retainFrom, payUntil, legalUntil,
    lines, keptGrossFils: sum(pay, "grossFils"),
    keptNetFils: sum(pay, "netFils") } };
}
