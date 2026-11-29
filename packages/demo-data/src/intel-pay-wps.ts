import {
  fieldAt,
  ibanChecksumOk,
  parseSif,
  ROUTING_CODES,
  validateSif,
  defaultLayout,
  type Finding,
} from "@payroll/wps";
import { AS_OF } from "./calendar";
import type { DemoCompany } from "./types";
import { PayrollBank, payrollBank } from "./workforce";

/**
 * File check before the bank (docs/specs/2026-11-29-intel-pay.md,
 * section 2). The validator in packages/wps does the checking; this
 * adds bank rule profiles as DATA, a fix list in plain words, proposals
 * that a person picks (never applied silently, never to the real pay
 * run) and a re-check. No bank-specific format is shipped: a note is
 * entered by a person with its source, and only two checks can be
 * parameterised.
 */

export type BankCheckType = "iban-bank-id" | "routing-code";

export interface BankNote {
  id: string;
  text: string;
  source: string;
  enteredBy: string;
  enteredOn: string;
  check: { type: BankCheckType; value: string } | null;
}

export interface BankProfile {
  id: string;
  bank: string;
  routingCode: string;
  notes: BankNote[];
}

export const BANK_SAMPLE_SOURCE = "Demo sample, not a bank document";

/** One profile per bank in the (partial, old) routing table. */
export function bankProfiles(): BankProfile[] {
  return ROUTING_CODES.map((r, i): BankProfile => ({
    id: `bank-${r.entityId}`, bank: r.name, routingCode: r.code,
    notes: i === 0 ? [{ id: "sample-1",
      text: `Sample reminder: ask ${payrollBank()} for its current file ` +
        `guide ` +
        "before each year end.", source: BANK_SAMPLE_SOURCE,
      enteredBy: "emp-029", enteredOn: "2026-10-12", check: null }] : [] }));
}

export const BANK_DECIDES = (): string => `${PayrollBank()} decides ` +
  "what it accepts. Rules here are notes you entered with their source; " +
  "the product ships none of its own and does not claim the file will be " +
  "accepted.";

const PLAIN: Record<string, string> = {
  ACCOUNT_LENGTH: "The account number is not 23 characters long (AE and " +
    "21 digits).",
  IBAN_CHECKSUM: "The IBAN does not add up: one digit is probably wrong.",
  ROUTING_IBAN_BANK_MISMATCH: "The IBAN belongs to a different bank than " +
    "the routing code on this line.",
  ROUTING_UNKNOWN: "This routing code is not in the bank table held here " +
    "(the table is partial and old).",
  ROUTING_FORMAT: "The routing code is not 9 digits.",
  AMOUNT_FORMAT: "An amount is not written with two decimals.",
  NEGATIVE_AMOUNT: "An amount is negative.",
  ID_FORMAT: "A person or employer number is not the right length.",
  DATE_FORMAT: "A date is not a real date.",
  DAYS_MISMATCH: "The number of days does not match the dates.",
  MONTH_MISMATCH: "A pay date falls outside the month of the file.",
  EDR_COUNT_MISMATCH: "The count at the end differs from the lines above.",
  TOTAL_MISMATCH: "The total at the end differs from the sum of the lines.",
  DUPLICATE_EMPLOYEE: "The same person appears twice.",
  ZERO_PAY: "A person is paid nothing this period.",
  FIELD_HAS_SPACES: "A field has spaces around it.",
  NON_ASCII: "A field has a character the file cannot hold.",
  FIELD_COUNT: "A line has the wrong number of fields.",
  EVP_MISSING: "Variable pay is above zero but its detail line is missing.",
  PAY_START_TOO_EARLY: "A pay start date is earlier than the file allows.",
  PAY_END_BEFORE_START: "A pay end date is before its start.",
  COUNT_FORMAT: "A count is not a whole number.",
  RECORD_TYPE: "A line is not a recognised kind of line.",
};

export const plainFinding = (f: Finding): string => PLAIN[f.code] ??
  "A line does not follow the file layout.";

export type WpsFixKind = "iban" | "routing" | "amount" | "none";

export interface FixChoice { id: string; label: string; value: string }

export interface FixProposal {
  id: string;
  kind: WpsFixKind;
  line: number;
  field: number;
  /** The validator's code, for tests; never shown. */
  code: string;
  plain: string;
  current: string;
  choices: FixChoice[];
  /** What to do when there is no proposal. */
  advice: string;
}

const lines = (text: string): string[] => text.split(/\r?\n/);

/** The person number (field 2) on an EDR line. */
export function personOfLine(text: string, line: number): string | null {
  const rec = parseSif(text).records.find((r) => r.line === line);
  return rec === undefined || rec.type === "SCR" ? null : fieldAt(rec, 2);
}

function ibanCandidates(bad: string, routing: string | null): string[] {
  const out = new Set<string>();
  const ok = (v: string): boolean => v !== bad && ibanChecksumOk(v) &&
    (routing === null || v.slice(4, 7) === routing.slice(1, 4));
  for (let i = 2; i < bad.length; i++) {
    for (let d = 0; d <= 9; d++) {
      const v = bad.slice(0, i) + String(d) + bad.slice(i + 1);
      if (ok(v)) out.add(v);
    }
    if (i + 1 < bad.length) {
      const v = bad.slice(0, i) + bad[i + 1] + bad[i] + bad.slice(i + 2);
      if (ok(v)) out.add(v);
    }
  }
  return [...out].slice(0, 5);
}

/** A proposal for each finding that can have one, and a note otherwise. */
export function proposalsFor(text: string, findings: readonly Finding[])
  : FixProposal[] {
  const recs = parseSif(text).records;
  const out: FixProposal[] = [];
  for (const f of findings) {
    const rec = recs.find((r) => r.line === f.line);
    const base = { id: `${f.code}:${f.line}:${f.field ?? 0}`, line: f.line,
      field: f.field ?? 0, code: f.code, plain: plainFinding(f),
      current: f.value };
    const none = (advice: string): FixProposal => ({ ...base, kind: "none",
      choices: [], advice });
    if (rec === undefined || f.field === null) {
      out.push(none("Check this line against the pay run."));
      continue;
    }
    if (f.code === "IBAN_CHECKSUM" || f.code === "ACCOUNT_LENGTH") {
      const routing = fieldAt(rec, 3);
      const c = f.code === "IBAN_CHECKSUM"
        ? ibanCandidates(fieldAt(rec, 4), /^\d{9}$/.test(routing)
          ? routing : null) : [];
      out.push(c.length === 0 ? none("No single-digit fix fits. Ask the " +
        "employee for the bank letter and enter the IBAN again.")
        : { ...base, kind: "iban", advice: "", choices: c.map((v, i) => ({
          id: `c${String(i)}`, value: v,
          label: `${v.slice(0, 4)} ... ${v.slice(-4)}` })) });
    } else if (f.code === "ROUTING_IBAN_BANK_MISMATCH" ||
      f.code === "ROUTING_UNKNOWN") {
      const iban = fieldAt(rec, 4);
      const own = fieldAt(rec, 3);
      const fromTable = ROUTING_CODES.filter((r) => r.entityId ===
        iban.slice(4, 7)).map((r) => ({ code: r.code, label: `${r.code} (${
        r.name}, table is partial and old)` }));
      const fromFile = [...new Set(recs.filter((r) => r.type === "EDR")
        .map((r) => fieldAt(r, 3)))].filter((x) => x !== own &&
        x.slice(1, 4) === iban.slice(4, 7) && !fromTable.some((t) =>
        t.code === x)).map((x) => ({ code: x,
        label: `${x} (used on other lines of this file)` }));
      const hits = [...fromTable, ...fromFile];
      out.push(hits.length === 1 ? { ...base, id: `routing:${f.line}`,
        field: 3, kind: "routing", advice: "", choices: [{ id: "r0",
          value: hits[0]!.code, label: hits[0]!.label }] }
        : none(`Ask ${payrollBank()} for the routing code that matches this ` +
          "person's account."));
    } else if (f.code === "AMOUNT_FORMAT" && /^\d+(\.\d+)?$/.test(f.value)) {
      const [w, fr = ""] = f.value.split(".");
      const v = `${w!}.${fr.padEnd(2, "0")}`;
      out.push(fr.length > 2 ? none("More than two decimals: round it in " +
        "the pay run, not here.") : { ...base, kind: "amount", advice: "",
        choices: [{ id: "a0", value: v, label: v }] });
    } else {
      out.push(none("Fix it in the pay run, then check again."));
    }
  }
  return out.filter((p, i) => out.findIndex((q) => q.id === p.id) === i);
}

/** The text with one field of one line replaced (a copy; the pay run is
 * never touched). */
export function applyFix(text: string, line: number, field: number,
  value: string): string {
  const ls = lines(text);
  const row = ls[line - 1];
  if (row === undefined || field < 1) return text;
  const f = row.split(",");
  if (field > f.length) return text;
  f[field - 1] = value;
  ls[line - 1] = f.join(",");
  return ls.join(text.includes("\r\n") ? "\r\n" : "\n");
}

/** A chosen fix applied to the copy. A routing code also goes on the
 * detail line that follows (it repeats the code above it). */
export function applyProposal(text: string, p: FixProposal, value: string)
  : string {
  let out = applyFix(text, p.line, p.field, value);
  if (p.kind === "routing") {
    const next = parseSif(text).records.find((r) => r.line === p.line + 1);
    if (next?.type === "EVP") out = applyFix(out, next.line, 3, value);
  }
  return out;
}

export interface NoteFinding { profile: string; noteId: string;
  line: number; plain: string }

/** The notes a person entered with a check, run over the file. */
export function noteFindings(text: string, profiles: readonly BankProfile[])
  : NoteFinding[] {
  const out: NoteFinding[] = [];
  for (const r of parseSif(text).records) {
    if (r.type !== "EDR") continue;
    const routing = fieldAt(r, 3);
    for (const p of profiles) {
      if (p.routingCode !== routing) continue;
      for (const n of p.notes) {
        if (n.check === null) continue;
        const bad = n.check.type === "iban-bank-id"
          ? fieldAt(r, 4).slice(4, 7) !== n.check.value
          : routing !== n.check.value;
        if (bad) out.push({ profile: p.bank, noteId: n.id, line: r.line,
          plain: `Your note for ${p.bank} says: ${n.text}` });
      }
    }
  }
  return out;
}

export interface FileCheck { findings: Finding[]; proposals: FixProposal[];
  notes: NoteFinding[] }

export function checkFile(text: string, profiles: readonly BankProfile[])
  : FileCheck {
  const findings = validateSif(text, defaultLayout, AS_OF);
  return { findings, proposals: proposalsFor(text, findings),
    notes: noteFindings(text, profiles) };
}

/** The real file with three faults added, to walk the proposals. */
export function sampleFaultyFile(c: DemoCompany): string {
  const edr = parseSif(c.sif.text).records.filter((r) => r.type === "EDR");
  let t = c.sif.text;
  const a = edr[0]!;
  const amount = fieldAt(a, 8);
  t = applyFix(t, a.line, 8, amount.replace(/\.00$/, "") === amount
    ? amount.replace(/0+$/, "") : amount.replace(/\.00$/, ""));
  const b = edr[1]!;
  const iban = fieldAt(b, 4);
  const d = (Number(iban[10]) + 1) % 10;
  t = applyFix(t, b.line, 4, iban.slice(0, 10) + String(d) + iban.slice(11));
  const e = edr[2]!;
  t = applyFix(t, e.line, 3, "803400001");
  const next = parseSif(c.sif.text).records.find((r) => r.line ===
    e.line + 1);
  if (next?.type === "EVP") t = applyFix(t, next.line, 3, "803400001");
  return t;
}
