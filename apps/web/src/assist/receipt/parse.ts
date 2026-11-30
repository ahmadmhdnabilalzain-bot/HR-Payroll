import { fold } from "../normalise";
import { amountsIn } from "./amount";
import { guessCategory } from "./category";
import { findDate } from "./dates";
import { missing, type Field, type Parsed } from "./types";

/**
 * Receipt text to a draft claim, by documented rules (no model): the
 * total is the amount on the last "total" line, the VAT the amount on
 * a "VAT" line, the date the first date, the merchant a labelled line
 * or else the first headline line, the category a keyword guess. Each
 * field is marked found, guessed or missing. A figure is only ever one
 * that is printed on the paper: nothing is added up or worked out.
 */
const re = (...parts: string[]): RegExp => new RegExp(parts.join("|"));
const SUBTOTAL = re("sub\\s?-?\\s?total", "net of vat", "before vat",
  "before tax", "قبل الضريبه", "المجموع الفرعي", "الفرعي");
const VAT_WORD = re("\\bvat\\b", "\\btax\\b", "ضريبه");
const INCLUSIVE = re("incl", "inclusive", "including", "شامل");
const TOTAL = re("\\btotal\\b", "amount due", "balance due", "grand",
  "net payable", "المجموع", "الاجمالي", "المطلوب", "الصافي", "المبلغ");
const SKIP_LINE = re("\\btrn\\b", "tax registration", "التسجيل الضريبي",
  "\\btel\\b", "phone");
const LABEL = new RegExp("^(merchant|store|shop|seller|vendor|supplier|" +
  "issued by|المتجر|البائع|التاجر|المحل)\\s*[:\\-]\\s*(.+)$", "i");
const NOT_NAME = new RegExp("receipt|invoice|tax|فاتوره|ايصال|date|" +
  "التاريخ|www|http|@|^[^a-z\\u0621-\\u064a]+$", "i");

const lines = (text: string): string[] => text.split(/\r?\n/)
  .map((l) => l.trim()).filter((l) => l !== "");

function currencyOf(text: string): Field<string> {
  const f = fold(text);
  if (/\baed\b|\bdhs?\b|dirham|د\.\s?ا|درهم/i.test(f)) return {
    value: "AED", confidence: "found", basis: "currency-mark" };
  const other = /\b(usd|eur|gbp|sar|inr)\b|[$€£]/i.exec(text);
  if (other !== null) return { value: other[0].toUpperCase(),
    confidence: "found", basis: "currency-mark" };
  return { value: "AED", confidence: "guessed", basis: "assumed-aed" };
}

function totalOf(text: string): Field<bigint> {
  let found: Field<bigint> | null = null;
  for (const l of lines(text)) {
    const f = fold(l);
    const vat = VAT_WORD.test(f) && !INCLUSIVE.test(f);
    if (SKIP_LINE.test(f) || SUBTOTAL.test(f) || vat || !TOTAL.test(f)) {
      continue;
    }
    const a = amountsIn(l).at(-1);
    if (a !== undefined) found = { value: a.fils, confidence: "found",
      basis: "total-line", what: l.slice(0, a.index).replace(/[:\s]+$/, "")
    };
  }
  if (found !== null) return found;
  const marked = lines(text).flatMap((l) => /aed|dhs|د\.\s?إ|درهم/i
    .test(l) ? amountsIn(l).slice(-1) : []);
  const only = marked[0];
  return marked.length === 1 && only !== undefined ? { value: only.fils,
    confidence: "guessed", basis: "only-amount" } : missing("no-total");
}

function vatOf(text: string, total: bigint | null): Field<bigint> {
  for (const l of lines(text)) {
    const f = fold(l);
    if (SKIP_LINE.test(f) || !VAT_WORD.test(f) || INCLUSIVE.test(f) ||
      SUBTOTAL.test(f)) continue;
    const a = amountsIn(l).at(-1);
    if (a === undefined) continue;
    if (total !== null && a.fils >= total) return missing("vat-too-big");
    return { value: a.fils, confidence: "found", basis: "vat-line" };
  }
  return missing("no-vat");
}

function merchantOf(text: string): Field<string> {
  for (const l of lines(text)) {
    const m = LABEL.exec(l);
    if (m !== null) return { value: (m[2] ?? "").trim(),
      confidence: "found", basis: "labelled", what: m[1] ?? "" };
  }
  const first = lines(text).find((l) => !NOT_NAME.test(fold(l)));
  return first === undefined ? missing("no-merchant") : { value: first,
    confidence: "guessed", basis: "first-line" };
}

export function parseReceipt(text: string): Parsed {
  const total = totalOf(text);
  const d = findDate(text);
  const cat = guessCategory(text);
  return {
    merchant: merchantOf(text),
    date: d === null ? missing("no-date") : d,
    currency: currencyOf(text),
    total,
    vat: vatOf(text, total.value),
    category: cat === null ? missing("no-category") : { value: cat.kind,
      confidence: "guessed", basis: "keyword", what: cat.word },
  };
}

/** How many fields were found or guessed, out of six. */
export const readCount = (p: Parsed): number =>
  Object.values(p).filter((f) => f.confidence !== "missing").length;
