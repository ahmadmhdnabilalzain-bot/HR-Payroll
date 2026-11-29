import { fils, type Fils } from "@payroll/engine";
import { displayDate } from "./display";
import {
  maskIban,
  aedText,
  type BankStatement,
  type ExpectedItem,
  type StatementLine,
} from "./recon";
import { PayrollBank, payrollBank, salaryFile } from "./workforce";

/**
 * The matching engine: pure, no clock. It pairs statement lines with
 * the payments the payroll expected (by reference or IBAN, then
 * amount), sorts every line into one class, proposes a one-tap fix for
 * each exception and ties the totals out. Money sign: a signed
 * "difference" is what the payroll expected less what the bank shows,
 * so the total difference is zero only when nothing is left over.
 */

export type LineClass = "matched" | "difference" | "bank-only" |
  "payroll-only" | "duplicate" | "returned";

export const CLASS_WORD: Record<LineClass, string> = {
  matched: "Matched", difference: "Matched with difference",
  get "bank-only"() { return `On ${payrollBank()} side only`; },
  "payroll-only": "On the payroll side only", duplicate: "Duplicate",
  returned: "Returned" };

export type ResolutionKind = "bank-charge" | "not-payroll" | "bank-fee" |
  "ignore-duplicate" | "carry" | "raised" | "reissue" | "hold" | "manual";

export const RESOLUTION_WORD: Record<ResolutionKind, string> = {
  "bank-charge": "Marked as a bank charge",
  "not-payroll": "Marked as not payroll",
  "bank-fee": "Accepted as a bank fee",
  "ignore-duplicate": "Repeat line ignored",
  carry: "Carried to the next statement",
  get raised() { return `Raised with ${payrollBank()}`; },
  reissue: "Re-issue in the next file",
  hold: "Pay held", manual: "Matched by hand" };

export interface Resolution {
  kind: ResolutionKind;
  by: string;
  role: string;
  on: string;
  /** The message drafted for the bank, when it was raised. */
  message?: string;
  /** The rule that did it on its own, if one did. */
  auto?: string;
}

export interface LearnedRule {
  id: string;
  /** In plain words: "Debits that say ACCOUNT MAINTENANCE FEE". */
  label: string;
  klass: "bank-only" | "difference";
  direction: "debit" | "credit";
  includes: string;
  /** For a difference: the most it may be (fils). */
  maxFils: number | null;
  resolve: ResolutionKind;
  by: string;
  on: string;
}

export interface Proposal {
  kind: ResolutionKind;
  label: string;
  reason: string;
  /** The rule one more tap would teach, or null. */
  learn: Omit<LearnedRule, "id" | "by" | "on"> | null;
}

export interface ReconException {
  id: string;
  klass: Exclude<LineClass, "matched">;
  lineIds: string[];
  itemId: string | null;
  title: string;
  why: string;
  /** ISO date it began (the line's date, or the due date). */
  since: string;
  /** Expected less bank, for this exception alone. */
  difference: Fils;
  proposal: Proposal;
  /** The message to the bank, drafted. */
  draft: string;
  resolution: Resolution | null;
}

export interface ReconRow {
  key: string;
  line: StatementLine | null;
  item: ExpectedItem | null;
  klass: LineClass;
  exceptionId: string | null;
  difference: Fils;
  /** Control rows (the salary file debit) sit outside the totals. */
  control: boolean;
}

export interface ReconTotals {
  expected: Fils;
  bank: Fils;
  difference: Fils;
  explained: Fils;
  unexplained: Fils;
}

export interface ReconResult {
  rows: ReconRow[];
  exceptions: ReconException[];
  totals: ReconTotals;
  counts: { lines: number; matched: number; exceptions: number;
    open: number; auto: number };
  /** The salary file against its debit on the statement. */
  fileCheck: { expected: Fils; bank: Fils; difference: Fils } | null;
  /** Steps by hand: checking every line, against one tap each. */
  manual: { before: number; after: number };
}

export interface ReconInput {
  expected: readonly ExpectedItem[];
  statement: BankStatement;
  resolutions: Readonly<Record<string, Resolution>>;
  /** Statement line id to the expected item picked by hand. */
  manual: Readonly<Record<string, string>>;
  rules: readonly LearnedRule[];
}

/** The matching rules, in plain words (shown beside the figures). A
 * function: one rule names the bank, so it is read when it is shown. */
export const TOLERANCE_RULES = (): readonly string[] => [
  "A line matches a payment when its reference or its account agrees.",
  "The amount must agree to the fils; up to AED 0.05 is rounding and " +
    "counts as a match.",
  "A line that agrees on reference but not amount is matched with a " +
    "difference and needs a look (a bank fee is usually under AED 25.00).",
  "The same bank reference twice is a duplicate; it is never counted " +
    "twice.",
  `A credit ${payrollBank()} gives back is returned: the person was not paid.`,
];

export const ROUNDING = 5n;

const eff = (l: StatementLine): bigint => l.direction === "debit"
  ? l.amount : -l.amount;

/** Signed amount of a line the bank paid out (confirmations count). */
const out = (l: StatementLine): bigint => l.memo ? l.amount : eff(l);

function sameKind(item: ExpectedItem, l: StatementLine): boolean {
  if (item.kind === "salary") return l.memo;
  return !l.memo;
}

function candidate(items: ExpectedItem[], l: StatementLine,
  taken: Set<string>): ExpectedItem | undefined {
  return items.find((x) => !taken.has(x.id) && sameKind(x, l) &&
    ((l.ourRef !== null && x.ourRef === l.ourRef) ||
      (x.iban !== null && l.iban !== null && x.iban === l.iban)));
}

const day = (iso: string): string => displayDate(iso);

function draftFor(k: LineClass, l: StatementLine | null,
  x: ExpectedItem | null, diff: bigint): string {
  const gap = diff < 0n ? -diff : diff;
  const ref = l?.reference ?? "";
  const acct = (l?.iban ?? x?.iban) == null ? ""
    : `the account ${maskIban((l?.iban ?? x?.iban)!)}`;
  const who = x === null ? "" : ` for ${x.name}`;
  switch (k) {
    case "returned": return `Hello, the salary credit${who} to ${acct} ` +
      `on ${day(l?.date ?? "")} (reference ${ref}) came back as ` +
      "account closed. Please confirm the reason and the date the " +
      "account closed. We will send a corrected account.";
    case "difference": return `Hello, the salary credit${who} to ${acct} ` +
      `(reference ${ref}) arrived ${aedText(gap)} short of the file. ` +
      "Please confirm what was taken and whether it will be refunded.";
    case "duplicate": return `Hello, the statement lists reference ${ref} ` +
      "twice. Please confirm the amount was applied once.";
    case "payroll-only": return `Hello, a credit${who} to ${acct}, ` +
      `sent in our ${salaryFile()}, is not on the statement. Please confirm ` +
      "its status and value date.";
    default: return `Hello, the statement shows a debit on ` +
      `${day(l?.date ?? "")} (reference ${ref}): ${l?.narrative ?? ""}. ` +
      "Please confirm what it is for.";
  }
}

function proposalFor(k: LineClass, l: StatementLine | null,
  x: ExpectedItem | null, note: string | null): Proposal {
  switch (k) {
    case "returned": return { kind: "reissue", learn: null,
      label: "Re-issue to a corrected account",
      reason: `${PayrollBank()} gave the credit back because the account is ` +
        "closed. Enter the new account, then re-issue in the next file." };
    case "difference": return { kind: "raised", learn: null,
      label: `Ask ${payrollBank()} for the difference`,
      reason: "The credit arrived short by a small amount, which is " +
        `usually a transfer charge. The message to ${payrollBank()} is ` +
          `ready.` };
    case "duplicate": return { kind: "ignore-duplicate", learn: null,
      label: "Ignore the repeat line",
      reason: "The same bank reference and amount appear twice. Only the " +
        "first moved aedText." };
    case "payroll-only": return { kind: "carry", learn: null,
      label: "Carry to the next statement",
      reason: note ?? "The credit is not on this statement. Check it on " +
        `the next one, or raise it with ${payrollBank()}.` };
    default: {
      const text = l?.narrative ?? "";
      const fee = /FEE|CHARGE/.test(text);
      return fee ? { kind: "bank-charge", label: "Mark as a bank charge",
        reason: "The narrative names a fee. It is not payroll.",
        learn: { label: `Debits that say ${text}`, klass: "bank-only",
          direction: "debit", includes: text, maxFils: null,
          resolve: "bank-charge" } }
        : { kind: "not-payroll", label: "Mark as not payroll",
          reason: "A payment to a service company, not to an employee.",
          learn: { label: `Debits that say ${text}`, klass: "bank-only",
            direction: "debit", includes: text, maxFils: null,
            resolve: "not-payroll" } };
    }
  }
}

function ruleFor(rules: readonly LearnedRule[], e: ReconException,
  l: StatementLine | null): LearnedRule | undefined {
  return rules.find((r) => r.klass === e.klass && l !== null &&
    l.direction === r.direction &&
    l.narrative.toUpperCase().includes(r.includes.toUpperCase()) &&
    (r.maxFils === null || Number(e.difference) <= r.maxFils));
}

/** Matches, classifies and ties out one period. */
export function reconcile(inp: ReconInput): ReconResult {
  const items = inp.expected.filter((x) => x.kind !== "salary-file");
  const control = inp.expected.find((x) => x.kind === "salary-file");
  const taken = new Set<string>();
  const seen = new Map<string, StatementLine>();
  const byRef = new Map(inp.statement.lines.map((l) => [l.reference, l]));
  const rows: ReconRow[] = [];
  const found: ReconException[] = [];
  const lineOf = new Map<string, StatementLine>();
  let bank = 0n;
  let controlLine: StatementLine | null = null;
  const add = (e: Omit<ReconException, "resolution" | "proposal" |
    "draft">, l: StatementLine | null, x: ExpectedItem | null,
    note: string | null = null): string => {
    found.push({ ...e, resolution: null, draft: draftFor(e.klass, l, x,
      e.difference), proposal: proposalFor(e.klass, l, x, note) });
    return e.id;
  };
  for (const l of inp.statement.lines) {
    lineOf.set(l.id, l);
    const first = seen.get(l.reference);
    if (first !== undefined && first.amount === l.amount) {
      const id = add({ id: `x:dup:${l.id}`, klass: "duplicate",
        lineIds: [l.id], itemId: null, since: l.date, difference: fils(0n),
        title: "Same bank reference twice",
        why: `The statement lists ${l.reference} twice. Only the first ` +
          "line is counted." }, l, null);
      rows.push({ key: l.id, line: l, item: null, klass: "duplicate",
        exceptionId: id, difference: fils(0n), control: false });
      continue;
    }
    seen.set(l.reference, l);
    if (l.returnOf !== null) continue; // paired with its credit below
    const picked = inp.manual[l.id];
    const item = picked !== undefined
      ? items.find((x) => x.id === picked && !taken.has(x.id))
      : control !== undefined && l.ourRef === control.ourRef
        ? control : candidate(items, l, taken);
    const back = inp.statement.lines.find((r) =>
      r.returnOf === l.reference);
    if (item === control && item !== undefined) {
      controlLine = l;
      rows.push({ key: l.id, line: l, item, klass: "matched",
        exceptionId: null, difference: fils(item.amount - l.amount),
        control: true });
      continue;
    }
    if (item === undefined) {
      const credit = l.direction === "credit";
      const diff = fils(credit ? l.amount : -l.amount);
      bank += eff(l);
      const id = add({ id: `x:bank:${l.id}`, klass: "bank-only",
        lineIds: [l.id], itemId: null, since: l.date, difference: diff,
        title: l.narrative,
        why: `${PayrollBank()} shows a payment the payroll did not expect.` },
      l, null);
      rows.push({ key: l.id, line: l, item: null, klass: "bank-only",
        exceptionId: id, difference: diff, control: false });
      continue;
    }
    taken.add(item.id);
    if (back !== undefined) {
      bank += 0n;
      const id = add({ id: `x:ret:${l.id}`, klass: "returned",
        lineIds: [l.id, back.id], itemId: item.id, since: back.date,
        difference: item.amount, title: `${item.name}: credit returned`,
        why: `${PayrollBank()} gave the credit back on ${day(back.date)}: ` +
          "account closed. The person has not been paid." }, l, item);
      rows.push({ key: l.id, line: l, item, klass: "returned",
        exceptionId: id, difference: item.amount, control: false });
      rows.push({ key: back.id, line: back, item: null, klass: "returned",
        exceptionId: id, difference: fils(0n), control: false });
      continue;
    }
    bank += out(l);
    const d = fils(item.amount - out(l));
    const abs = d < 0n ? -d : d;
    if (abs <= ROUNDING) {
      rows.push({ key: l.id, line: l, item, klass: "matched",
        exceptionId: null, difference: d, control: false });
      continue;
    }
    const id = add({ id: `x:diff:${l.id}`, klass: "difference",
      lineIds: [l.id], itemId: item.id, since: l.date, difference: d,
      title: `${item.name}: amount differs`,
      why: `${PayrollBank()} credited ${aedText(out(l))} against ` +
        `${aedText(item.amount)} in the file.` }, l, item);
    rows.push({ key: l.id, line: l, item, klass: "difference",
      exceptionId: id, difference: d, control: false });
  }
  // Credits the bank gives back with nothing to give back from.
  for (const l of inp.statement.lines) {
    if (l.returnOf === null) continue;
    const orig = byRef.get(l.returnOf);
    if (orig !== undefined && rows.some((r) => r.line === orig)) continue;
    bank -= l.amount;
    const id = add({ id: `x:bank:${l.id}`, klass: "bank-only",
      lineIds: [l.id], itemId: null, since: l.date,
      difference: l.amount, title: l.narrative,
      why: "A credit came back for a payment not in this payroll." },
    l, null);
    rows.push({ key: l.id, line: l, item: null, klass: "bank-only",
      exceptionId: id, difference: l.amount, control: false });
  }
  for (const x of items) {
    if (taken.has(x.id)) continue;
    const note = inp.statement.pending.find((p) => p.ourRef === x.ourRef);
    const id = add({ id: `x:pay:${x.id}`, klass: "payroll-only",
      lineIds: [], itemId: x.id, since: x.due, difference: x.amount,
      title: `${x.name}: not on the statement`,
      why: note === undefined ? "The payroll expected this payment; the " +
        "bank has not shown it." : `${note.text}. It is after the ` +
        `statement date ${day(inp.statement.to)}.` }, null, x,
    note === undefined ? null : `${note.text}. It should be on the next ` +
      "statement.");
    rows.push({ key: x.id, line: null, item: x, klass: "payroll-only",
      exceptionId: id, difference: x.amount, control: false });
  }
  const exceptions = found.map((e) => {
    const l = lineOf.get(e.lineIds[0] ?? "") ?? null;
    const mine = inp.resolutions[e.id];
    const rule = mine === undefined ? ruleFor(inp.rules, e, l)
      : undefined;
    const resolution: Resolution | null = mine ?? (rule === undefined
      ? null : { kind: rule.resolve, by: rule.by, role: "rule",
        on: inp.statement.to, auto: rule.id });
    return { ...e, resolution };
  });
  const expected = items.reduce((n, x) => n + x.amount, 0n);
  const sum = (xs: ReconException[]): bigint =>
    xs.reduce((n, e) => n + e.difference, 0n);
  const rounding = rows.filter((r) => r.klass === "matched" && !r.control)
    .reduce((n, r) => n + r.difference, 0n);
  const difference = expected - bank;
  const explained = sum(exceptions.filter((e) => e.resolution !== null)) +
    rounding;
  const open = exceptions.filter((e) => e.resolution === null).length;
  const lines = inp.statement.lines.length;
  const matched = rows.filter((r) => r.klass === "matched").length;
  return { rows: rows.map((r) => ({ ...r })), exceptions,
    totals: { expected: fils(expected), bank: fils(bank),
      difference: fils(difference), explained: fils(explained),
      unexplained: fils(difference - explained) },
    counts: { lines, matched, exceptions: exceptions.length, open,
      auto: exceptions.filter((e) => e.resolution?.auto !== undefined)
        .length },
    fileCheck: control === undefined || controlLine === null ? null
      : { expected: control.amount, bank: controlLine.amount,
        difference: fils(control.amount - controlLine.amount) },
    manual: { before: lines, after: open + 1 } };
}

/** Sign-off needs every exception resolved. */
export const canSignOff = (r: ReconResult): boolean =>
  r.counts.open === 0 && r.totals.unexplained === 0n;
