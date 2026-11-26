import type { FindingCode } from "@payroll/contract";
import { parseAed, type Fils } from "@payroll/engine";
import { ibanChecksumOk } from "@payroll/wps";

/** One cell read: a value (maybe with a warning) or a finding code. */
export type Read<T> =
  | { ok: true; value: T; warning?: FindingCode; note?: string }
  | { ok: false; code: FindingCode };

const no = (code: FindingCode): Read<never> => ({ ok: false, code });

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

function realDate(y: number, m: number, d: number): string | null {
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 ||
    t.getUTCDate() !== d) return null;
  return t.toISOString().slice(0, 10);
}

/** ISO, or day first (`DD/MM/YYYY`, `DD-MM-YYYY`), Ruling 6. */
export function readDate(s: string): Read<string> {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (iso !== null) {
    const v = realDate(+iso[1]!, +iso[2]!, +iso[3]!);
    return v === null ? no("INVALID_DATE") : { ok: true, value: v };
  }
  const dm = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (dm === null) return no("INVALID_DATE");
  const [d, m, y] = [+dm[1]!, +dm[2]!, +dm[3]!];
  const v = realDate(y, m, d);
  if (v === null) return no("INVALID_DATE");
  if (d > 12 || m > 12 || d === m) return { ok: true, value: v };
  return { ok: true, value: v, warning: "DAY_FIRST_ASSUMED",
    note: `read as ${d} ${MONTHS[m - 1]} ${y}` };
}

const GROUPED = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/;
const PLAIN = /^\d+(\.\d{1,2})?$/;

/** AED text (optional `AED` or `د.إ`, thousands commas) to fils. */
export function readMoney(s: string): Read<Fils> {
  const t = s.replace(/^(AED|د\.إ)\s*/i, "").replace(/\s+/g, "");
  if (t.startsWith("-")) return no("NEGATIVE_AMOUNT");
  if (!GROUPED.test(t) && !PLAIN.test(t)) return no("INVALID_MONEY");
  const digits = t.replace(/,/g, "");
  if (digits.replace(/\..*$/, "").length > 9) return no("INVALID_MONEY");
  return { ok: true, value: parseAed(digits) };
}

export function readInt(s: string, min: number, max: number)
  : Read<number> {
  if (!/^-?\d{1,9}$/.test(s)) return no("INVALID_INT");
  const n = Number(s);
  return n < min || n > max ? no("INVALID_INT") : { ok: true, value: n };
}

/** Case-insensitive; the canonical spelling is returned. */
export function readEnum(s: string, values: readonly string[])
  : Read<string> {
  const v = values.find((x) => x.toLowerCase() === s.toLowerCase());
  return v === undefined ? no("INVALID_ENUM") : { ok: true, value: v };
}

/** `H:MM` or `HH:MM`, 00:00 to 23:59, as `HH:MM`. */
export function readTime(s: string): Read<string> {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (m === null || +m[1]! > 23 || +m[2]! > 59) return no("INVALID_TIME");
  return { ok: true, value: `${m[1]!.padStart(2, "0")}:${m[2]}` };
}

export function readEmail(s: string): Read<string> {
  return /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 254
    ? { ok: true, value: s } : no("INVALID_EMAIL");
}

export function readCountry(s: string): Read<string> {
  return /^[A-Za-z]{2}$/.test(s) ? { ok: true, value: s.toUpperCase() }
    : no("INVALID_COUNTRY");
}

/** Spaces removed, `AE` + 21 digits; a checksum miss is a warning. */
export function readIban(s: string): Read<string> {
  const v = s.replace(/\s+/g, "").toUpperCase();
  if (!/^AE\d{21}$/.test(v)) return no("INVALID_IBAN");
  return ibanChecksumOk(v) ? { ok: true, value: v }
    : { ok: true, value: v, warning: "IBAN_CHECKSUM" };
}

export function readRouting(s: string): Read<string> {
  return /^\d{9}$/.test(s) ? { ok: true, value: s } : no("INVALID_ROUTING");
}

/** Zero-padded to 14 digits (labour person id). */
export function readPersonId(s: string): Read<string> {
  return /^\d{1,14}$/.test(s) ? { ok: true, value: s.padStart(14, "0") }
    : no("INVALID_PERSON_ID");
}

/** Dashes removed, `784` + 12 digits. */
export function readEmiratesId(s: string): Read<string> {
  const v = s.replace(/-/g, "");
  return /^784\d{12}$/.test(v) ? { ok: true, value: v }
    : no("INVALID_EMIRATES_ID");
}

/**
 * A cell echoed in a finding message: quoted, control and non-ASCII
 * characters as `?`, cut to 40 characters. Never for sensitive fields.
 */
export function echoValue(v: string): string {
  const safe = [...v].map((ch) => {
    const c = ch.codePointAt(0)!;
    return c < 0x20 || c > 0x7e ? "?" : ch;
  }).join("").slice(0, 40);
  return `"${safe}"`;
}
