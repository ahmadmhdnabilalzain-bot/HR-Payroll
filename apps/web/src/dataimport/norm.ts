import { fils, type Fils } from "@payroll/engine";

/**
 * Plain text, date and number reading for the data import (PEO-024).
 * Pure: no clock, no random source. Every reader returns null for a
 * value it cannot read, never a guess.
 */

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN = "۰۱۲۳۴۵۶۷۸۹";

/** Bidi marks, zero-width characters and the byte order mark. */
const INVISIBLE = /[​-‏‪-‮⁦-⁩﻿]/g;

/** Arabic-Indic and Persian digits become 0-9; the Arabic decimal
 * and thousands marks become "." and ",". */
export function westernDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹٫٬]/g, (c) => {
    if (c === "٫") return ".";
    if (c === "٬") return ",";
    const a = ARABIC_INDIC.indexOf(c);
    return String(a >= 0 ? a : PERSIAN.indexOf(c));
  });
}

/** A cell as text: invisible marks out, spaces collapsed, NFC. */
export function cleanText(v: string | undefined): string {
  return (v ?? "").replace(INVISIBLE, "").normalize("NFC")
    .replace(/\s+/g, " ").trim();
}

/** A spreadsheet would read this text as a formula. */
export const looksLikeFormula = (v: string): boolean =>
  /^[=+\-@＝＋－＠]/.test(v);

/** Letters (any script, Arabic included), marks, spaces and . ' -. */
export const isNameText = (v: string): boolean =>
  /^[\p{L}\p{M}][\p{L}\p{M}\s'.\-]*$/u.test(v) && v.length <= 80;

/** A staff id: letters, digits and - _ . / , 2 to 32 characters. */
export const isIdText = (v: string): boolean =>
  /^[A-Za-z0-9][A-Za-z0-9\-_./]{1,31}$/.test(v);

/** The key two spellings of one id share. */
export const keyOf = (v: string): string => v.trim().toUpperCase();

const leap = (y: number): boolean =>
  (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function daysIn(y: number, m: number): number {
  if (m === 2) return leap(y) ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

function iso(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 ||
    d > daysIn(y, m)) return null;
  const p = (n: number, w: number): string => String(n).padStart(w, "0");
  return `${p(y, 4)}-${p(m, 2)}-${p(d, 2)}`;
}

/**
 * A real calendar date as ISO. Read: 2026-03-09, 2026/03/09,
 * 09/03/2026, 09-03-2026 and 09.03.2026 (day first, as the UAE writes
 * it; a 4-digit year is required). Anything else, and any day that is
 * not on the calendar (31 Feb), is null.
 */
export function parseDate(text: string): string | null {
  const v = westernDigits(cleanText(text));
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(v);
  if (m !== null) return iso(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(v);
  if (m !== null) return iso(Number(m[3]), Number(m[2]), Number(m[1]));
  return null;
}

/** Whole years from one ISO day to another (birthdays counted). */
export function yearsBetween(from: string, to: string): number {
  const y = Number(to.slice(0, 4)) - Number(from.slice(0, 4));
  return to.slice(5) < from.slice(5) ? y - 1 : y;
}

/**
 * An amount in fils from "12,345.60", "AED 12345.6" or "١٢٣٤٥٫٦٠".
 * At most 2 decimals; a comma only as a thousands mark; no sign (a
 * negative figure is rejected by the caller's rule, not read).
 * Integer fils, so nothing here is ever a float.
 */
export function parseFils(text: string): number | null {
  const v = westernDigits(cleanText(text)).replace(/^AED\s*/i, "")
    .replace(/\s*AED$/i, "");
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(v)) return null;
  const [whole = "", frac = ""] = v.replace(/,/g, "").split(".");
  const fils = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return Number.isSafeInteger(fils) && fils <= 1e13 ? fils : null;
}

/** Days with up to 2 decimals as hundredths of a day (0 to 366). */
export function parseDays(text: string): number | null {
  const v = westernDigits(cleanText(text));
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(v)) return null;
  const [w = "", f = ""] = v.split(".");
  const h = Number(w) * 100 + Number(f.padEnd(2, "0"));
  return h <= 36600 ? h : null;
}

/** 123456 fils as "1234.56" (plain, for a CSV or a test). */
export function filsPlain(f: number): string {
  const n = Math.abs(f);
  return `${f < 0 ? "-" : ""}${Math.floor(n / 100)}.` +
    String(n % 100).padStart(2, "0");
}

/** 1250 hundredths as "12.5". */
export const daysPlain = (h: number): string =>
  String(h / 100);

/** An IBAN as letters and digits only, upper case; its shape is the
 * check (2 letters, 2 digits, 11 to 30 letters or digits, and the
 * mod-97 test). Null when it does not hold. */
export function normaliseIban(text: string): string | null {
  const v = cleanText(text).replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v)) return null;
  const moved = v.slice(4) + v.slice(0, 4);
  let r = 0;
  for (const c of moved) {
    const n = c >= "A" ? String(c.charCodeAt(0) - 55) : c;
    for (const dgt of n) r = (r * 10 + Number(dgt)) % 97;
  }
  return r === 1 ? v : null;
}

/** An account shown as its last 4 only. */
export const maskIban = (v: string): string =>
  `${v.slice(0, 2)}•• •••• ${v.slice(-4)}`;

/** Fils held as a plain number, as money for the shared <Money/>. */
export const toFils = (n: number): Fils => fils(BigInt(n));
