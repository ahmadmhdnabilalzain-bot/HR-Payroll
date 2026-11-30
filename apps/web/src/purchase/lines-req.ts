import { isValidIsoDate, purchaseNet } from "@payroll/engine";
import { isExpenseAccount } from "../payables/chart";
import type { PayablesSlice } from "../payables/model";
import { world } from "../payables/world";
import { clean, MAX_LINES, type Host } from "./helpers";
import type { Fils, Milli, WantLine } from "./model";
import { stockPort } from "./ports";

/**
 * The lines of a requisition or an RFQ as a person types them, and the
 * checks the reducers run on them (never the screen's word for it).
 * Quantities are whole thousandths (2.5 units is 2500 milli); prices
 * whole fils. The caps keep every product and sum a safe integer.
 */
export type LineInput = Omit<WantLine, "id">;

/** The most of one line: 100,000 units, 10 million dirhams a unit. */
export const MAX_QTY_MILLI = 100_000_000;
export const MAX_UNIT_FILS = 1_000_000_000;
export const TITLE_MAX = 200;
export const DESC_MAX = 200;
export const NOTE_MAX = 500;

const whole = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= min &&
  n <= max;

export const qtyOk = (n: unknown): n is Milli =>
  whole(n, 1, MAX_QTY_MILLI);
export const unitOk = (n: unknown): n is Fils => whole(n, 0, MAX_UNIT_FILS);
export const daysOk = (n: unknown): n is number => whole(n, 0, 730);

/** A cost centre code ("CC-110"): letters, digits and dashes. */
export const centreOk = (c: string): boolean =>
  /^[A-Za-z0-9][A-Za-z0-9-]{0,23}$/.test(c);

export const dateOk = (d: string): boolean =>
  typeof d === "string" && isValidIsoDate(d);

/** One typed line, checked and cleaned; null when it is refused. */
export function lineOk(l: LineInput, id: string): WantLine | null {
  const description = clean(String(l.description ?? ""), DESC_MAX);
  if (description === "" || !qtyOk(l.qtyMilli) ||
    !unitOk(l.estUnitFils) || !isExpenseAccount(l.account)) return null;
  const st = stockPort();
  if (l.itemId !== null && (!st.on || !st.hasItem(l.itemId))) return null;
  return { id, description, qtyMilli: l.qtyMilli,
    estUnitFils: l.estUnitFils, account: l.account, itemId: l.itemId };
}

/** Every line checked, ids from the counter; null when any fails. */
export function linesOk(ls: readonly LineInput[], next: number):
  WantLine[] | null {
  if (!Array.isArray(ls) || ls.length === 0 || ls.length > MAX_LINES) {
    return null;
  }
  const out = ls.map((l, k) => lineOk(l, `ln-${next + k}`));
  return out.some((x) => x === null) ? null : out as WantLine[];
}

/** The estimate of the lines: each line's net, half up, added. */
export const estimateOf = (ls: readonly WantLine[]): Fils =>
  ls.reduce((a, l) => a + purchaseNet(l.qtyMilli, l.estUnitFils), 0);

/** The suppliers Payables knows (its master), or none when it is off. */
export function knownSuppliers(s: Host): Set<string> {
  const pay = (s as Host & Partial<PayablesSlice>).payables;
  return new Set(pay === undefined ? [] : world(pay).suppliers
    .map((x) => x.id));
}

const EASTERN = "٠١٢٣٤٥٦٧٨٩";

/** "2.5" as 2500 milli; up to three decimals, more than zero. */
export function parseQty(text: string): Milli | null {
  const t = text.trim().replace(/[٠-٩]/g, (d) =>
    String(EASTERN.indexOf(d))).replace("٫", ".");
  const m = /^(\d{1,9})(?:\.(\d{1,3}))?$/.exec(t);
  if (m === null) return null;
  const n = Number(m[1]) * 1000 + Number((m[2] ?? "").padEnd(3, "0"));
  return qtyOk(n) ? n : null;
}

/** 2500 milli as "2.5"; 3000 as "3". */
export function qtyText(n: Milli): string {
  const whole = Math.trunc(n / 1000);
  const part = String(n % 1000).padStart(3, "0").replace(/0+$/, "");
  return part === "" ? String(whole) : `${whole}.${part}`;
}
