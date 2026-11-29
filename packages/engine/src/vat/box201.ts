import { isValidIsoDate } from "../dates";
import { EngineError } from "../errors";
import {
  LEDGER_ZERO,
  ledgerAdd,
  ledgerSub,
  type LedgerFils,
} from "../ledger/money";
import type { DecidedTreatment } from "../ledger/treatment";
import { EMIRATES, type Emirate } from "../tax/vat201-layout";
import type { AdjustmentKey, MiddleBox } from "../tax/vat201-types";
import { flagsOf, type Proposed, type UnverifiedCode } from "./unverified";
import type { VatDirection } from "./resolve";

/** A posted ledger line, as the VAT working reads it. */
export interface PostedVatLine {
  id: string;
  direction: VatDirection;
  treatment: DecidedTreatment;
  /** Emirate of the fixed establishment; needed for standard sales
   * (ER 72(2), Box 1 by emirate). */
  emirate: Emirate | null;
  net: LedgerFils;
  vat: LedgerFils;
  /** Input tax a named person decided to deduct on a purchase line;
   * null means undecided. The engine never decides it. */
  decidedInputVat: LedgerFils | null;
  /** Supply between members of one tax group, disregarded (ER 12(1)). */
  intraTaxGroup: boolean;
}

/** Boxes 2, 6 and 7 are entered from EmaraTax, never computed. */
export type EnteredBox =
  | { kind: "not-entered" }
  | { kind: "none" }
  | { kind: "entered"; amount: LedgerFils; vat: LedgerFils };

export interface LedgerVat201Input {
  periodStart: string;
  periodEnd: string;
  lines: readonly PostedVatLine[];
  box2: EnteredBox;
  box6: EnteredBox;
  box7: EnteredBox;
  adjustments: Partial<Record<AdjustmentKey, LedgerFils>>;
  refundRequested: boolean;
}

export interface LedgerBoxFigure {
  amount: LedgerFils | null;
  vat: LedgerFils | null;
  adjustment: LedgerFils | null;
}

export type LedgerVat201ProblemCode =
  | "EMIRATE_REQUIRED" | "INPUT_TAX_UNDECIDED" | "DECIDED_EXCEEDS_VAT"
  | "DECIDED_ON_UNTAXED" | "VAT_ON_NON_STANDARD" | "TREATMENT_DIRECTION_INVALID"
  | "FTA_BOX_NOT_ENTERED";

export interface LedgerVat201Problem {
  code: LedgerVat201ProblemCode;
  lineIds: string[];
  box: string | null;
}

export interface Excluded {
  id: string;
  reason: "tax-group" | "out-of-scope" | "no-box-for-purchase" |
    "import-entered-from-customs";
}

export interface LedgerVat201 extends Proposed {
  layout: "guide-2021-v4.0";
  completeness: "complete" | "incomplete";
  box1: Record<Emirate, LedgerBoxFigure>;
  boxes: Record<MiddleBox, LedgerBoxFigure>;
  box12: LedgerFils | null;
  box13: LedgerFils | null;
  box14: LedgerFils | null;
  box15: boolean | null;
  problems: LedgerVat201Problem[];
  excluded: Excluded[];
  warnings: ("NEGATIVE_BOX" | "REFUND_NOT_APPLICABLE" | "NIL_RETURN")[];
  notComputed: string[];
}

const NULL_FIG: LedgerBoxFigure = { amount: null, vat: null,
  adjustment: null };

interface Sum { amount: LedgerFils; vat: LedgerFils; unknown: boolean }

class Sums {
  readonly map = new Map<string, Sum>();
  readonly problems = new Map<string, LedgerVat201Problem>();
  readonly excluded: Excluded[] = [];

  add(key: string, amount: LedgerFils, vat: LedgerFils | null): void {
    const s = this.map.get(key) ??
      { amount: LEDGER_ZERO, vat: LEDGER_ZERO, unknown: false };
    s.amount = ledgerAdd(s.amount, amount);
    if (vat === null) s.unknown = true;
    else s.vat = ledgerAdd(s.vat, vat);
    this.map.set(key, s);
  }

  problem(code: LedgerVat201ProblemCode, id: string, box: string | null):
    void {
    const k = `${code}|${box ?? ""}`;
    const p = this.problems.get(k) ?? { code, lineIds: [], box };
    p.lineIds.push(id);
    this.problems.set(k, p);
  }
}

/** The decided figure, kept even when it is out of range, so the
 * problem and the figure show together; null when undecided. */
function checkDecided(s: Sums, l: PostedVatLine, box: string):
  LedgerFils | null {
  const d = l.decidedInputVat;
  if (d === null) {
    s.problem("INPUT_TAX_UNDECIDED", l.id, box);
    return null;
  }
  const inside = l.vat >= 0n ? d >= 0n && d <= l.vat : d <= 0n && d >= l.vat;
  if (!inside) s.problem("DECIDED_EXCEEDS_VAT", l.id, box);
  return d;
}

function noVat(s: Sums, l: PostedVatLine, box: string | null): void {
  if (l.vat !== LEDGER_ZERO) s.problem("VAT_ON_NON_STANDARD", l.id, box);
}

function placeSale(s: Sums, l: PostedVatLine): void {
  if (l.treatment === "standard") {
    if (l.emirate === null) s.problem("EMIRATE_REQUIRED", l.id, "1");
    else s.add(`1:${l.emirate}`, l.net, l.vat);
  } else if (l.treatment === "zero" || l.treatment === "exempt") {
    const box = l.treatment === "zero" ? "4" : "5";
    s.add(box, l.net, null);
    noVat(s, l, box);
  } else if (l.treatment === "out-of-scope") {
    s.excluded.push({ id: l.id, reason: "out-of-scope" });
    noVat(s, l, null);
  } else s.problem("TREATMENT_DIRECTION_INVALID", l.id, null);
}

function placePurchase(s: Sums, l: PostedVatLine): void {
  if (l.treatment === "standard") {
    s.add("9", l.net, checkDecided(s, l, "9"));
  } else if (l.treatment === "reverse-charge") {
    s.add("3", l.net, l.vat);
    s.add("10", l.net, checkDecided(s, l, "10"));
  } else if (l.treatment === "import") {
    s.excluded.push({ id: l.id, reason: "import-entered-from-customs" });
    if (l.decidedInputVat !== null && l.decidedInputVat !== LEDGER_ZERO) {
      s.problem("DECIDED_ON_UNTAXED", l.id, null);
    }
  } else {
    s.excluded.push({ id: l.id, reason: l.treatment === "out-of-scope"
      ? "out-of-scope" : "no-box-for-purchase" });
    noVat(s, l, null);
    // A decided figure left out of every box is shown, not dropped.
    if (l.decidedInputVat !== null && l.decidedInputVat !== LEDGER_ZERO) {
      s.problem("DECIDED_ON_UNTAXED", l.id, null);
    }
  }
}

function place(lines: readonly PostedVatLine[]): Sums {
  const s = new Sums();
  for (const l of lines) {
    if (l.intraTaxGroup) {
      s.excluded.push({ id: l.id, reason: "tax-group" });
      continue;
    }
    if (l.direction === "sale") placeSale(s, l);
    else placePurchase(s, l);
  }
  return s;
}

function figure(sums: Sums, key: string, adj: LedgerFils | null,
  withVat = true): LedgerBoxFigure {
  const v = sums.map.get(key);
  const vat = !withVat || v?.unknown ? null : v?.vat ?? LEDGER_ZERO;
  return { amount: v?.amount ?? LEDGER_ZERO, vat, adjustment: adj };
}

function entered(box: string, b: EnteredBox, s: Sums): LedgerBoxFigure {
  if (b.kind === "entered") {
    return { amount: b.amount, vat: b.vat, adjustment: null };
  }
  if (b.kind === "none") {
    return { amount: LEDGER_ZERO, vat: LEDGER_ZERO, adjustment: null };
  }
  s.problem("FTA_BOX_NOT_ENTERED", "-", box);
  return { ...NULL_FIG };
}

function colSum(figs: LedgerBoxFigure[], k: keyof LedgerBoxFigure):
  LedgerFils | null {
  const vals = figs.map((f) => f[k]).filter((v) => v !== null);
  return vals.length === 0 ? null : vals.reduce(ledgerAdd, LEDGER_ZERO);
}

function sumFigures(figs: LedgerBoxFigure[]): LedgerBoxFigure {
  return { amount: colSum(figs, "amount"), vat: colSum(figs, "vat"),
    adjustment: colSum(figs, "adjustment") };
}

function checkPeriod(i: LedgerVat201Input): void {
  const ok = isValidIsoDate(i.periodStart) && isValidIsoDate(i.periodEnd) &&
    i.periodStart <= i.periodEnd;
  if (!ok) {
    throw new EngineError("INVALID_PERIOD",
      "periodStart and periodEnd must be ISO dates, start first");
  }
}

const NOT_COMPUTED = [
  "Additional Reporting Requirements section (not read)",
  "Boxes 2, 6 and 7 are entered from the FTA, never computed",
  "Bad debt relief and other adjustments are entered per box",
];

/**
 * BOOKS MODE ONLY (spec 3.7): in sub-ledger mode the product computes
 * no Box 9 or 10, no decided figure and no return, so this function is
 * not called there. It mirrors `computeVat201` in the signed ledger
 * domain; a differential test pins the two to the same boxes.
 *
 * VAT 201 boxes from posted ledger lines, in signed fils: a credit
 * note's negative lines reverse its invoice inside the box. Standard
 * sales go to Box 1 by emirate, zero-rated to Box 4, exempt to Box 5;
 * a reverse-charge purchase shows in Box 3 (tax in full) and Box 10
 * (only the part a person decided). Box 9 takes only the decided
 * input tax; nothing here decides it. Imports, out-of-scope lines and
 * tax-group supplies are listed as excluded. Any problem leaves the
 * totals empty rather than a figure that looks complete. The layout is
 * the 2021 guide: the current form was not found.
 */
export function computeLedgerVat201(i: LedgerVat201Input): LedgerVat201 {
  checkPeriod(i);
  const s = place(i.lines);
  const adj = (k: AdjustmentKey): LedgerFils | null =>
    i.adjustments[k] ?? LEDGER_ZERO;
  const box1 = {} as Record<Emirate, LedgerBoxFigure>;
  for (const e of EMIRATES) box1[e] = figure(s, `1:${e}`, adj(`1:${e}`));
  const m: Record<Exclude<MiddleBox, "8" | "11">, LedgerBoxFigure> = {
    "2": entered("2", i.box2, s), "3": figure(s, "3", adj("3")),
    "4": figure(s, "4", null, false), "5": figure(s, "5", null, false),
    "6": entered("6", i.box6, s), "7": entered("7", i.box7, s),
    "9": figure(s, "9", adj("9")), "10": figure(s, "10", adj("10")),
  };
  return finish(i, s, box1, m);
}

function finish(i: LedgerVat201Input, s: Sums,
  box1: Record<Emirate, LedgerBoxFigure>,
  m: Record<Exclude<MiddleBox, "8" | "11">, LedgerBoxFigure>):
  LedgerVat201 {
  const problems = [...s.problems.values()];
  const box8 = sumFigures([...EMIRATES.map((e) => box1[e]), m["2"], m["3"],
    m["4"], m["5"], m["6"], m["7"]]);
  const box11 = sumFigures([m["9"], m["10"]]);
  const sound = problems.length === 0;
  const b12 = ledgerAdd(box8.vat ?? LEDGER_ZERO,
    box8.adjustment ?? LEDGER_ZERO);
  const b13 = ledgerAdd(box11.vat ?? LEDGER_ZERO,
    box11.adjustment ?? LEDGER_ZERO);
  const b14 = ledgerSub(b12, b13);
  const r: LedgerVat201 = {
    status: "proposed", layout: "guide-2021-v4.0",
    completeness: sound ? "complete" : "incomplete",
    box1, boxes: { ...m, "8": sound ? box8 : { ...NULL_FIG },
      "11": sound ? box11 : { ...NULL_FIG } },
    box12: sound ? b12 : null, box13: sound ? b13 : null,
    box14: sound ? b14 : null,
    box15: sound && b14 < 0n ? i.refundRequested : null,
    problems, excluded: s.excluded, warnings: [],
    notComputed: [...NOT_COMPUTED],
    unverified: flagsOf(["VAT201_LAYOUT_2021_GUIDE"] as UnverifiedCode[]),
  };
  r.warnings = warningsOf(r, i);
  return r;
}

function warningsOf(r: LedgerVat201, i: LedgerVat201Input):
  LedgerVat201["warnings"] {
  const w: LedgerVat201["warnings"] = [];
  const figs = [...Object.values(r.box1), ...Object.values(r.boxes)];
  const neg = figs.some((f) => [f.amount, f.vat, f.adjustment]
    .some((v) => v !== null && v < 0n));
  if (neg || [r.box12, r.box13, r.box14].some((v) => v !== null && v < 0n)) {
    w.push("NEGATIVE_BOX");
  }
  if (i.refundRequested && r.box14 !== null && r.box14 >= 0n) {
    w.push("REFUND_NOT_APPLICABLE");
  }
  const fta = [i.box2, i.box6, i.box7];
  if (i.lines.length === 0 && fta.every((b) => b.kind === "none")) {
    w.push("NIL_RETURN");
  }
  return w;
}
