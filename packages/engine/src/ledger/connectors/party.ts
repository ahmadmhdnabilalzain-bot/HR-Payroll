import { unsafeClientText, type ExportCell, type ExportTable } from "../export";
import { parseDelimited, unguard } from "./csv";
import {
  PARTY_FIELDS,
  type Party,
  type PartyField,
  type PartyKind,
  type PartyLayout,
} from "./types";

export type PartyProblemCode = "empty-file" | "wrong-header" |
  "wrong-columns" | "wrong-constant" | "empty-name" | "empty-code" |
  "bad-email" | "bad-phone" | "bad-currency" | "bad-terms" |
  "duplicate-code" | "duplicate-name" | "unsafe-text" | "too-long";

export interface PartyProblem {
  /** Row number in the file (1 is the header). */
  row: number;
  code: PartyProblemCode;
  /** The column's name, or an empty text. */
  column: string;
  /** The offending value, cut short; never an amount. */
  text: string;
}

export interface PartyRead {
  parties: Party[];
  problems: PartyProblem[];
  ok: boolean;
}

const MAX = 120;
const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
const PHONE = /^\+?[0-9][0-9 ()-]{4,19}$/;
const CURRENCY = /^[A-Z]{3}$/;
const TERMS = /^[A-Za-z0-9][A-Za-z0-9 .-]{0,29}$/;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;

const cut = (t: string): string => t.length > 24 ? `${t.slice(0, 24)}...` : t;

/**
 * A supplier or customer file in a target's own column layout, read into
 * rows with row-level problems. Nothing is changed: the caller keeps the
 * rows only when `ok`. A phone may start with a plus; every other text
 * that starts like a formula (= + - @) is refused.
 */
export function readParties(layout: PartyLayout, text: string): PartyRead {
  const rows = parseDelimited(text);
  const problems: PartyProblem[] = [];
  const parties: Party[] = [];
  const head = rows[0];
  const bad = (row: number, code: PartyProblemCode, column: string,
    v: string): number => problems.push({ row, code, column,
    text: cut(v) });
  if (head === undefined || rows.every((r) => r.every((c) => c === ""))) {
    bad(1, "empty-file", "", "");
    return { parties, problems, ok: false };
  }
  const same = head.length === layout.header.length &&
    layout.header.every((h, i) => h.toLowerCase() ===
      (head[i] ?? "").trim().toLowerCase());
  if (!same) {
    bad(1, "wrong-header", "", head.join(","));
    return { parties, problems, ok: false };
  }
  const codes = new Set<string>();
  const names = new Set<string>();
  rows.slice(1).forEach((r, i) => {
    const row = i + 2;
    if (r.length === 1 && r[0] === "") return;
    if (r.length !== layout.header.length) {
      bad(row, "wrong-columns", "", `${r.length} columns`);
      return;
    }
    const p = Object.fromEntries(PARTY_FIELDS.map((f) => [f, ""])) as Party;
    const before = problems.length;
    layout.columns.forEach((c, k) => {
      const raw = unguard((r[k] ?? "").trim());
      const col = layout.header[k] ?? "";
      if (typeof c !== "string") {
        if (raw !== c.fixed) bad(row, "wrong-constant", col, raw);
        return;
      }
      p[c] = raw;
      if (raw.length > MAX) bad(row, "too-long", col, raw);
      if (CONTROL.test(raw) || (c !== "phone" ? unsafeClientText(raw)
        : /^[=@\-＝＋－＠]/.test(raw))) bad(row, "unsafe-text", col, raw);
    });
    const field = (f: PartyField): string =>
      layout.header[layout.columns.indexOf(f)] ?? f;
    if (layout.required.includes("name") && p.name === "") {
      bad(row, "empty-name", field("name"), "");
    }
    if (layout.required.includes("code") && p.code === "") {
      bad(row, "empty-code", field("code"), "");
    }
    if (p.email !== "" && !EMAIL.test(p.email)) {
      bad(row, "bad-email", field("email"), p.email);
    }
    if (p.phone !== "" && !PHONE.test(p.phone)) {
      bad(row, "bad-phone", field("phone"), p.phone);
    }
    if (p.currency !== "" && !CURRENCY.test(p.currency)) {
      bad(row, "bad-currency", field("currency"), p.currency);
    }
    if (p.terms !== "" && !TERMS.test(p.terms)) {
      bad(row, "bad-terms", field("terms"), p.terms);
    }
    if (p.code !== "") {
      if (codes.has(p.code)) bad(row, "duplicate-code", field("code"),
        p.code);
      codes.add(p.code);
    }
    const key = p.name.toLowerCase();
    if (p.name !== "") {
      if (names.has(key)) bad(row, "duplicate-name", field("name"),
        p.name);
      names.add(key);
    }
    if (problems.length === before) parties.push(p);
  });
  if (parties.length === 0 && problems.length === 0) {
    bad(1, "empty-file", "", "");
  }
  return { parties, problems, ok: problems.length === 0 };
}

/** The table of a party file in a layout (the demo's sample files). */
export function partyTable(layout: PartyLayout, parties: readonly Party[])
  : ExportTable {
  return { lead: [], header: [...layout.header],
    rows: parties.map((p): ExportCell[] => layout.columns.map((c) =>
      typeof c === "string" ? p[c] : c.fixed)) };
}

const P = (code: string, name: string, slug: string, n: number,
  terms: string): Party => ({ code, name, email: `accounts@${slug}.example`,
  phone: `+971 4 555 01${String(n).padStart(2, "0")}`, currency: "AED",
  terms });

/** Fictional parties for the demo: no real business or person. */
export function sampleParties(kind: PartyKind): Party[] {
  return kind === "supplier"
    ? [P("SUP-001", "Dune Stationery Trading", "dune-stationery", 1, "30"),
      P("SUP-002", "Harbour Cleaning Services", "harbour-cleaning", 2,
        "45"),
      P("SUP-003", "Palm Court Catering", "palm-court", 3, "30")]
    : [P("CUS-001", "Falcon Logistics Demo", "falcon-logistics", 4, "30"),
      P("CUS-002", "Oasis Training Academy", "oasis-training", 5, "15"),
      P("CUS-003", "Sandline Events", "sandline-events", 6, "30")];
}

/**
 * The same sample with three deliberate faults, for showing the error
 * log: a bad email, a code used twice, and a missing name.
 */
export function faultyParties(kind: PartyKind): Party[] {
  const [a, b, c] = sampleParties(kind) as [Party, Party, Party];
  return [a, { ...b, email: "not-an-email" }, { ...c, code: a.code },
    { ...c, code: `${a.code}-X`, name: "" }];
}
