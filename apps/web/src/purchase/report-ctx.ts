import { fils, type Fils as Money } from "@payroll/engine";
import type { Lang } from "../i18n/types";
import type { World } from "../payables/model";
import type { PurchaseState } from "./model";
import { AR, EN, type Say, type WordKey } from "./words";

/**
 * What the report builders read: the slice, Payables' world (null when
 * Payables is off), the demo clock and the words. Plain data and plain
 * functions, so every figure is worked out without React and tested.
 */
export interface RepCtx {
  p: PurchaseState;
  pay: World | null;
  /** The demo clock's date (ISO); never the machine's clock. */
  today: string;
  lang: Lang;
  say: Say;
  /** A supplier's name (Payables' master), "" when unknown. */
  supplier: (id: string) => string;
  centre: (id: string) => string;
  day: (iso: string | null) => string;
}

const fill = (text: string, v: Readonly<Record<string, string | number>>)
  : string => text.replace(/\{(\w+)\}/g, (m, k: string) =>
  v[k] === undefined ? m : String(v[k]));

/** The words of a language, without React (builders, rows, tests). */
export const sayIn = (lang: Lang): Say => (k: WordKey, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k], v);

/** A whole number of fils as the engine's money type. */
export const money = (n: number): Money => fils(BigInt(n));

/** Thousandths of a unit as plain text: 2500 is "2.5". */
export function qtyText(milli: number): string {
  const neg = milli < 0;
  const a = Math.abs(milli);
  const whole = Math.floor(a / 1000);
  const frac = String(a % 1000).padStart(3, "0").replace(/0+$/, "");
  return `${neg ? "-" : ""}${whole}${frac === "" ? "" : `.${frac}`}`;
}

/** Basis points as a percentage with one decimal: 7500 is "75.0%". */
export function pctText(bp: number, signed = false): string {
  const sign = signed && bp > 0 ? "+" : bp < 0 ? "-" : "";
  const a = Math.abs(bp);
  const tenths = Math.round(a / 10);
  return `${sign}${Math.floor(tenths / 10)}.${tenths % 10}%`;
}

/** The latest date stamped anywhere in the slice, "" when none. Every
 * action stamps the demo clock's date, so once anything is made this
 * is the demo's today; it needs no data source (the nav count). */
export function lastStamp(p: PurchaseState): string {
  let at = "";
  const see = (d: string | null): void => {
    if (d !== null && d > at) at = d;
  };
  for (const r of p.requisitions) {
    see(r.on);
    r.signs.forEach((x) => see(x.on));
  }
  for (const o of p.orders) {
    see(o.on);
    see(o.sentOn);
    o.signs.forEach((x) => see(x.on));
  }
  p.rfqs.forEach((x) => see(x.on));
  p.receipts.forEach((x) => see(x.on));
  p.invoices.forEach((x) => see(x.on));
  return at;
}

/** The context a page hands the builders (a `Pur` is one). */
export const ctxOf = (x: RepCtx): RepCtx => ({ p: x.p, pay: x.pay,
  today: x.today, lang: x.lang, say: x.say, supplier: x.supplier,
  centre: x.centre, day: x.day });
