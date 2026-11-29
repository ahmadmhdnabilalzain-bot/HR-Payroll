import { linesOf, regionOf, type Line } from "./layout";
import { parseFils, showFils } from "./money";
import type { RawPage } from "./pdf-read";
import type {
  DocClass, FieldKey, Mark, ReadField, ReadLine, Region,
} from "./types";

/**
 * Fields from the lines of a text layer. How sure a mark is comes only
 * from HOW the value was found: a label matched and the value passed
 * its own format test is "sure"; found by position or pattern alone is
 * "check"; a guess is "unsure". A field that is not there is left out.
 * Nothing here knows which sample a file is.
 */
export interface Extracted {
  docClass: DocClass;
  classBasis: string;
  language: "en" | "ar" | "other";
  fields: ReadField[];
  lines: ReadLine[];
}

const rx = (parts: string[], flags: string): RegExp =>
  new RegExp(parts.join(""), flags);

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug",
  "sep", "oct", "nov", "dec"];
const DATE = "(\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{4}|" +
  "\\d{1,2}\\s+[A-Za-z]{3,9}\\.?,?\\s+\\d{4})";
const MONEY = "([\\d,]+\\.\\d{2})";

/** A printed date as ISO, or null when it is not a real date. */
export function isoDate(raw: string): string | null {
  const t = raw.trim();
  let y = 0, m = 0, d = 0;
  let r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (r !== null) { y = +r[1]!; m = +r[2]!; d = +r[3]!; }
  else if ((r = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t)) !== null) {
    d = +r[1]!; m = +r[2]!; y = +r[3]!;
  } else if ((r = /^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/
    .exec(t)) !== null) {
    d = +r[1]!; y = +r[3]!;
    m = MONTHS.indexOf(r[2]!.slice(0, 3).toLowerCase()) + 1;
  } else return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (m < 1 || dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-` +
    `${String(d).padStart(2, "0")}`;
}

interface Hit { key: FieldKey; value: string; mark: Mark; basis: string;
  line: Line; from: number; to: number }

const hit = (key: FieldKey, value: string, mark: Mark, basis: string,
  line: Line, from: number, to: number): Hit =>
  ({ key, value, mark, basis, line, from, to });

/** First match of `re` on any line; group 1 is the value. */
function find(lines: Line[], re: RegExp,
  skip?: (l: Line) => boolean): { line: Line; m: RegExpExecArray;
    from: number; to: number }[] {
  const out: { line: Line; m: RegExpExecArray; from: number;
    to: number }[] = [];
  for (const line of lines) {
    if (skip?.(line) === true) continue;
    const m = re.exec(line.text);
    if (m === null || m[1] === undefined) continue;
    const from = m.index + m[0].lastIndexOf(m[1]);
    out.push({ line, m, from, to: from + m[1].length });
  }
  return out;
}

export function classOf(text: string): { docClass: DocClass;
  basis: string } {
  const rules: [DocClass, RegExp, string][] = [
    ["fine-notice", rx([
        "traffic\\s+(?:fine|violation)|fine\\s+notice|violation",
        "\\s+notice|black\\s+points"], "i"),
      "the words of a fine notice"],
    ["identity-document", rx([
        "passport|residence\\s+(?:visa|permit)|emirates\\s+id|i",
        "dentity\\s+card|labour\\s+card|work\\s+permit"], "i"),
      "the name of an identity paper"],
    ["quotation", /\bquotation\b|\bquote\b|pro-?forma/i,
      "the word quotation"],
    ["invoice", /tax\s+invoice|\binvoice\b/i, "the word invoice"],
    ["receipt", /\breceipt\b/i, "the word receipt"],
  ];
  for (const [c, re, why] of rules) {
    const m = re.exec(text);
    if (m !== null) return { docClass: c, basis: `${why} ("${m[0]}")` };
  }
  return { docClass: "unknown", basis: "no known document words" };
}

const moneyOf = (line: Line, re: RegExp): { v: string; from: number;
  to: number } | null => {
  const m = re.exec(line.text);
  if (m === null || m[1] === undefined) return null;
  const from = m.index + m[0].lastIndexOf(m[1]);
  return { v: m[1], from, to: from + m[1].length };
};

function invoiceHits(lines: Line[]): { hits: Hit[]; rows: ReadLine[] } {
  const hits: Hit[] = [];
  const add = (h: Hit | null): void => { if (h !== null) hits.push(h); };
  const label = (key: FieldKey, re: RegExp, valid: (v: string) => boolean,
    word: string, skip?: (l: Line) => boolean, norm?: (v: string) => string)
    : void => {
    const found = find(lines, re, skip);
    const f = found[0];
    if (f === undefined) return;
    const raw = f.m[1]!.trim();
    const ok = valid(raw);
    add(hit(key, norm === undefined ? raw : norm(raw),
      found.length > 1 ? "check" : ok ? "sure" : "check",
      `${found.length > 1 ? "first of " + found.length + " matches, " : ""
      }found beside the label ${word}${ok ? "" : "; the value looks odd"}`,
      f.line, f.from, f.to));
  };

  label("number", rx([
      "(?:tax\\s+)?invoice\\s*(?:no\\.?|number|#|ref\\.?)\\s*[:#",
      "]?\\s*([A-Z0-9][A-Z0-9\\-/]{2,})"], "i"),
    (v) => /\d/.test(v), "Invoice number");
  label("issueDate", new RegExp("(?:invoice\\s+date|date\\s+of\\s+issue|" +
    "issue\\s+date|issued|date)\\s*[:]?\\s*" + DATE, "i"),
  (v) => isoDate(v) !== null, "Date",
  (l) => /due|expir|valid/i.test(l.text), (v) => isoDate(v) ?? v);
  label("dueDate", new RegExp("(?:due\\s+date|payment\\s+due|due)\\s*[:]?" +
    "\\s*" + DATE, "i"), (v) => isoDate(v) !== null, "Due date", undefined,
  (v) => isoDate(v) ?? v);
  label("po", rx(["\\b(?:PO|purchase\\s+order)\\s*(?:no\\.?|number|ref\\.?)?",
      "\\s*[:#]\\s*([A-Z0-9][A-Z0-9\\-/]{2,})"], "i"),
    () => true, "PO");

  // TRN: 15 digits, labelled.
  const trn = find(lines, rx([
      "(?:\\bTRN\\b|tax\\s+registration\\s+(?:number|no\\.?)|VAT",
      "\\s+(?:reg(?:istration)?\\.?\\s*)?(?:no\\.?|number))\\s*[",
      ":#]?\\s*(\\d[\\d\\s-]{12,20}\\d)"], "i"));
  const t0 = trn[0];
  if (t0 !== undefined) {
    const digits = t0.m[1]!.replace(/\D/g, "");
    add(hit("trn", digits, digits.length === 15 && trn.length === 1
      ? "sure" : "check", digits.length !== 15
      ? `found beside the label TRN, but it has ${digits.length} digits`
      : trn.length > 1 ? "first of several TRNs on the page (supplier " +
        "is the upper one)" : "found beside the label TRN, 15 digits",
    t0.line, t0.from, t0.to));
  }
  // IBAN.
  const ib = find(lines, /\b(AE\s?\d{2}(?:\s?\d){19})\b/);
  const i0 = ib[0];
  if (i0 !== undefined) {
    const v = i0.m[1]!.replace(/\s/g, "");
    const labelled = /iban/i.test(i0.line.text);
    add(hit("iban", v, v.length === 23 && labelled ? "sure" : "check",
      labelled ? "found beside the label IBAN" : "an AE account number " +
        "with no label", i0.line, i0.from, i0.to));
  }
  // Totals.
  const tot = (key: FieldKey, re: RegExp, word: string,
    pick: "first" | "last", skip?: (l: Line) => boolean): void => {
    const ms = lines.filter((l) => skip?.(l) !== true).map((l) =>
      ({ l, m: moneyOf(l, re) })).filter((x) => x.m !== null);
    const f = pick === "last" ? ms[ms.length - 1] : ms[0];
    if (f === undefined || f.m === null) return;
    add(hit(key, showFils(parseFils(f.m.v) ?? 0n), ms.length > 1 &&
      pick === "first"
      ? "check" : "sure", `found on the line labelled ${word}`, f.l,
    f.m.from, f.m.to));
  };
  tot("subtotal", new RegExp("^\\s*(?:sub\\s*-?\\s*total|net\\s+amount|" +
    "total\\s+(?:before|excluding|excl\\.?)\\s+vat)\\b[^\\d]*" + MONEY +
    "\\s*$", "i"), "Subtotal", "first");
  tot("vat", new RegExp("^\\s*(?:vat|value\\s+added\\s+tax|tax)\\b" +
    "(?![^\\d]*(?:reg|trn|no\\b))[^\\d]*(?:\\d+(?:\\.\\d+)?\\s*%[^\\d]*)?" +
    MONEY + "\\s*$", "i"), "VAT", "first");
  tot("total", new RegExp("^\\s*(?:grand\\s+total|total(?:\\s+(?:due|" +
    "amount|payable|incl\\w*\\.?(?:\\s+vat)?))?)\\b(?!\\s+(?:before|excl))" +
    "[^\\d]*" + MONEY + "\\s*$", "i"), "Total", "last",
  (l) => /sub\s*-?\s*total/i.test(l.text));
  // Currency.
  const cur = lines.find((l) => /\bAED\b/.test(l.text));
  if (cur !== undefined) {
    const at = cur.text.indexOf("AED");
    add(hit("currency", "AED", "sure", "AED is printed on the page", cur,
      at, at + 3));
  }
  // Supplier: the largest text at the top that is not a document title.
  const first = lines.filter((l) => l.page === 0);
  const title = rx(["^(?:tax\\s+)?(?:invoice|quotation|quote|receipt|credi",
      "t\\s+note)\\b"], "i");
  const skipCell = (t: string): boolean => title.test(t.trim()) ||
    /^\s*(?:bill(?:ed)?\s+to|to|date|page)\b/i.test(t) ||
    !/[A-Za-z]{3}/.test(t);
  const cands = first.slice(0, 12).flatMap((l) => l.cells.filter((c) =>
    !skipCell(c.text)).map((c) => ({ l, c })));
  const big = cands.reduce<typeof cands[number] | undefined>((b, x) =>
    b === undefined || x.l.size > b.l.size + 0.5 ? x : b, undefined);
  const named = find(lines, rx([
      "^\\s*(?:supplier|vendor|from|issued\\s+by)\\s*:\\s*(.+?)",
      "\\s*$"], "i"));
  if (named[0] !== undefined) {
    add(hit("supplier", named[0].m[1]!, "sure", "found beside the label " +
      "Supplier", named[0].line, named[0].from, named[0].to));
  } else if (big !== undefined) {
    const co = rx(["\\b(?:LLC|L\\.L\\.C|FZE|FZ-?LLC|FZCO|Ltd|Limited|Tradin",
        "g|Establishment|Est\\.?|Services|Co\\.?|Company|Garage|",
        "Stationery|Furniture)\\b"], "i")
      .test(big.c.text);
    const from = big.l.text.indexOf(big.c.text, big.c.at);
    add(hit("supplier", big.c.text, co && trn.length > 0 ? "sure"
      : "check", co ? "the largest text at the top, with a company word"
      : "the largest text at the top of the page", big.l, from,
    from + big.c.text.length));
    // Address: the next small line with a place word or a digit.
    const next = first[first.indexOf(big.l) + 1];
    if (next !== undefined && rx([
        "\\d|box|street|road|abu dhabi|dubai|sharjah|ajman|fuj",
        "airah|ras al|umm al|al ain|tower|building|floor|indu",
        "strial|warehouse|shop|office"], "i")
      .test(next.text) && !/\bTRN\b|invoice|date|tax reg|vat reg/i
      .test(next.text)) {
      add(hit("address", next.cells[0]?.text ?? next.text.trim(), "check",
        "the line under the supplier name", next, 0,
        (next.cells[0]?.text ?? next.text).length));
    }
  }

  // Lines of the table: a header with Description, rows under it.
  const rows: ReadLine[] = [];
  const hi = lines.findIndex((l) => /description|item|particulars/i
    .test(l.text) && /amount|total|price/i.test(l.text));
  if (hi >= 0) {
    for (let k = hi + 1; k < lines.length; k++) {
      const l = lines[k]!;
      if (l.page !== lines[hi]!.page) break;
      if (/^\s*(?:sub\s*-?\s*total|total|vat|tax|grand|net)\b/i
        .test(l.text)) break;
      const cs = l.cells.map((c) => c.text).filter((c) => c !== "");
      const last = cs[cs.length - 1];
      if (cs.length < 2 || last === undefined ||
        parseFils(last) === null) continue;
      const amt = parseFils(last)!;
      const qty = cs.length >= 3 && /^\d+(?:\.\d+)?$/.test(cs[1]!)
        ? cs[1]! : cs.length >= 4 && /^\d+(?:\.\d+)?$/.test(cs[cs.length - 3]!)
          ? cs[cs.length - 3]! : "";
      const unitC = cs.length >= 4 ? parseFils(cs[cs.length - 2]!) : null;
      rows.push({ description: cs[0]!, qty,
        unit: unitC === null ? "" : showFils(unitC), amount: showFils(amt),
        region: regionOf(l, 0, l.text.length) });
    }
  }
  return { hits, rows };
}

function fineHits(lines: Line[]): Hit[] {
  const hits: Hit[] = [];
  const one = (key: FieldKey, re: RegExp, word: string,
    norm?: (v: string) => string, ok?: (v: string) => boolean): void => {
    const f = find(lines, re)[0];
    if (f === undefined) return;
    const raw = f.m[1]!.trim();
    const v = norm === undefined ? raw : norm(raw);
    hits.push(hit(key, v, ok === undefined || ok(raw) ? "sure" : "check",
      `found beside the label ${word}`, f.line, f.from, f.to));
  };
  one("noticeNumber", rx([
      "(?:notice|fine|violation|ticket)\\s*(?:no\\.?|number|#)",
      "\\s*[:#]?\\s*([A-Z0-9][A-Z0-9-]{4,})"], "i"),
    "Notice number");
  one("plate", /(?:plate|vehicle)\s*(?:no\.?|number)?\s*:\s*(.+?)\s*$/i,
    "Plate");
  one("place", /(?:place|location)\s*:\s*(.+?)\s*$/i, "Place");
  one("offenceDate", new RegExp("(?:violation|offence|offense|incident)?" +
    "\\s*date(?:\\s+and\\s+time)?\\s*:\\s*" + DATE, "i"), "Date",
  (v) => isoDate(v) ?? v, (v) => isoDate(v) !== null);
  one("amount", rx([
      "(?:fine\\s+)?amount(?:\\s*\\(AED\\))?\\s*:?\\s*(?:AED\\s*)?",
      "([\\d,]+(?:\\.\\d{2})?)"], "i"),
    "Amount", (v) => showFils(parseFils(v) ?? 0n));
  const top = lines.find((l) => l.page === 0 && /[A-Za-z]{4}/.test(l.text) &&
    !/notice|fine|violation/i.test(l.text));
  if (top !== undefined) hits.push(hit("supplier", top.text.trim(), "check",
    "the first line of the notice (issuer)", top, 0, top.text.length));
  return hits;
}

function idHits(lines: Line[], text: string): Hit[] {
  const hits: Hit[] = [];
  const one = (key: FieldKey, re: RegExp, word: string,
    norm?: (v: string) => string, ok?: (v: string) => boolean): void => {
    const f = find(lines, re)[0];
    if (f === undefined) return;
    const raw = f.m[1]!.trim();
    hits.push(hit(key, norm === undefined ? raw : norm(raw),
      ok === undefined || ok(raw) ? "sure" : "check",
      `found beside the label ${word}`, f.line, f.from, f.to));
  };
  one("holder", /(?:full\s+name|holder|name)\s*:\s*(.+?)\s*$/i, "Name");
  one("idNumber", rx(["(?:passport|permit|id|card|document|file)\\s*(?:no\\.?|",
      "number)\\s*:\\s*([A-Z0-9][A-Z0-9\\s/-]{4,}?)\\s*$"], "i"),
    "Number");
  one("idIssued", new RegExp("(?:date\\s+of\\s+issue|issued(?:\\s+on)?)" +
    "\\s*:\\s*" + DATE, "i"), "Date of issue", (v) => isoDate(v) ?? v,
  (v) => isoDate(v) !== null);
  one("idExpires", new RegExp("(?:date\\s+of\\s+expiry|expiry\\s+date|" +
    "expires(?:\\s+on)?|valid\\s+until)\\s*:\\s*" + DATE, "i"),
  "Date of expiry", (v) => isoDate(v) ?? v, (v) => isoDate(v) !== null);
  const kinds: [RegExp, string][] = [[/residence\s+(?:visa|permit)/i,
    "Residence visa"], [/emirates\s+id|identity\s+card/i, "Emirates ID"],
  [/labour\s+card|work\s+permit/i, "Labour card"], [/passport/i, "Passport"]];
  const k = kinds.find(([re]) => re.test(text));
  const first = lines.find((l) => k !== undefined && k[0].test(l.text));
  if (k !== undefined && first !== undefined) {
    const m = k[0].exec(first.text)!;
    hits.push(hit("docType", k[1], "check", `the words "${m[0]}" on the ` +
      "page", first, m.index, m.index + m[0].length));
  }
  return hits;
}

const ARABIC = /[؀-ۿ]/;

/** The main entry: pages in, document class and fields out. */
export function extractFields(pages: readonly RawPage[]): Extracted {
  const lines = linesOf(pages);
  const all = lines.map((l) => l.text).join("\n");
  const { docClass, basis } = classOf(all);
  const arabic = (all.match(/[؀-ۿ]/g) ?? []).length;
  const language = arabic > all.length / 4 ? "ar" : ARABIC.test(all)
    ? "other" : "en";
  let hits: Hit[] = [];
  let rows: ReadLine[] = [];
  if (docClass === "fine-notice") hits = fineHits(lines);
  else if (docClass === "identity-document") hits = idHits(lines, all);
  else if (docClass !== "unknown") {
    const r = invoiceHits(lines);
    hits = r.hits;
    rows = r.rows;
  } else {
    hits = [];
  }
  const fields: ReadField[] = hits.map((h) => ({ key: h.key,
    value: h.value, confidence: h.mark, basis: h.basis,
    source: "text-layer", region: regionOf(h.line, h.from, h.to) as Region }));
  return { docClass, classBasis: basis, language, fields, lines: rows };
}
