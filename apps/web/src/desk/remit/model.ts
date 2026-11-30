import { fils, type Fils } from "@payroll/engine";
import { parseAmountInput } from "../../i18n/amount-input";
import type { DeskCtx, Viewer } from "../ctx";
import { entriesOf, type DeskEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";
import type { Quote, RemittancePartnerPort } from "./port";

export { IDEA };

/**
 * A person's own seat only. HR and the General manager are people too:
 * they may keep their own instruction and see counts of use. The IT
 * seat and the read-only seat see nothing.
 */
export const mayOpen = (v: Viewer): boolean => !v.readOnly &&
  v.role !== "it";

/** HR and the General manager see counts of use, never who or how much. */
export const seesCounts = (v: Viewer): boolean =>
  v.role === "hr" || v.role === "gm";

export const MAX_SPLITS = 5;
export const MAX_LABEL = 40;

export type Mode = "percent" | "fixed";

export interface Split {
  ref: string;
  label: string;
  currency: string;
  mode: Mode;
  /** Percentage in hundredths of a percent (1500 = 15.00%). */
  bps: number | null;
  /** A fixed amount in dirhams. */
  fixed: Fils | null;
  on: string;
}

const splitOf = (e: DeskEntry): Split => {
  const mode: Mode = e.data["mode"] === "percent" ? "percent" : "fixed";
  const v = Number(e.data["value"] ?? 0);
  return { ref: e.ref, label: e.note, currency: String(e.data["cur"]),
    mode, bps: mode === "percent" ? v : null,
    fixed: mode === "fixed" ? fils(BigInt(v)) : null, on: e.on };
};

/** Instructions not ended, optionally one person's. */
function active(s: DeskSlice, who: string | null): DeskEntry[] {
  const ended = new Set(entriesOf(s, IDEA, "split-end")
    .map((e) => e.ref));
  return entriesOf(s, IDEA, "split-add").filter((e) =>
    !ended.has(e.ref) && (who === null || e.by === who));
}

/** The signed-in person's own instructions: nobody else's. */
export const splitsOf = (c: DeskCtx, s: DeskSlice): Split[] =>
  active(s, c.viewer.me).map(splitOf);

/** How many people use it and how many instructions: no names and no
 * amounts, so HR and the General manager can see it. */
export function counts(s: DeskSlice): { people: number;
  instructions: number } {
  const all = active(s, null);
  return { people: new Set(all.map((e) => e.by)).size,
    instructions: all.length };
}

/** The pay the person's own payslip shows, when it is in the salary
 * file; null when it is held out or there is no payslip. */
export function netOf(c: DeskCtx): Fils | null {
  const p = c.d.people.payslip(c.viewer.me);
  return p === null || p.held !== null ? null : p.netFils;
}

export interface Conversion {
  gross: Fils;
  fee: Fils;
  /** What is converted: the amount less the fee, never below zero. */
  base: Fils;
  rateMicro: bigint;
  /** Whole minor units of the other currency (floored). */
  out: bigint;
}

/** Converts dirhams at a quote: (amount - fee) x rate, floored. */
export function convert(amount: Fils, q: Quote): Conversion {
  const base = fils(amount > q.fee ? amount - q.fee : 0n);
  return { gross: amount, fee: q.fee, base, rateMicro: q.rateMicro,
    out: (base * q.rateMicro) / 1_000_000n };
}

export interface Priced {
  split: Split;
  /** Dirhams this instruction splits off, or null (no pay to read). */
  amount: Fils | null;
  quote: Quote | null;
  conv: Conversion | null;
}

export const amountOf = (sp: Split, net: Fils | null): Fils | null =>
  sp.mode === "fixed" ? sp.fixed
    : net === null ? null : fils(net * BigInt(sp.bps ?? 0) / 10_000n);

export function priced(c: DeskCtx, s: DeskSlice,
  port: RemittancePartnerPort): Priced[] {
  const net = netOf(c);
  return splitsOf(c, s).map((split) => {
    const amount = amountOf(split, net);
    const quote = amount === null ? null
      : port.quote({ currency: split.currency, amount });
    return { split, amount, quote, conv: amount === null || quote === null
      ? null : convert(amount, quote) };
  });
}

export interface Draft { label: string; currency: string; mode: Mode;
  text: string }
export type Check =
  | { ok: true; value: number }
  | { ok: false; error: "label" | "currency" | "value" | "over" | "many" };

/** The text of a form into a stored value, or the first thing wrong. */
export function check(c: DeskCtx, s: DeskSlice,
  port: RemittancePartnerPort, d: Draft): Check {
  const label = d.label.trim();
  if (label === "" || label.length > MAX_LABEL) {
    return { ok: false, error: "label" };
  }
  if (!port.currencies().some((x) => x.code === d.currency)) {
    return { ok: false, error: "currency" };
  }
  const t = d.text.trim().replace(/,/g, "");
  let value = 0;
  if (d.mode === "percent") {
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) {
      return { ok: false, error: "value" };
    }
    value = Math.round(Number(t) * 100);
    if (value < 1 || value > 10_000) return { ok: false, error: "value" };
  } else {
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) {
      return { ok: false, error: "value" };
    }
    value = Number(parseAmountInput(t));
    if (value < 1) return { ok: false, error: "value" };
  }
  const mine = splitsOf(c, s);
  if (mine.length >= MAX_SPLITS) return { ok: false, error: "many" };
  const net = netOf(c);
  const now = splitOf({ seq: 0, idea: IDEA, kind: "split-add", ref: "",
    by: "", on: "", note: label,
    data: { mode: d.mode, value, cur: d.currency } });
  const all = [...mine, now];
  const pct = all.reduce((n, x) => n + (x.bps ?? 0), 0);
  const total = net === null ? null : all.reduce((n, x) =>
    n + BigInt(amountOf(x, net) ?? 0n), 0n);
  if (pct > 10_000 || (net !== null && total !== null && total > net)) {
    return { ok: false, error: "over" };
  }
  return { ok: true, value };
}

/** One line of an explanation (words by key; amounts through Money). */
export interface ExLine {
  key: string;
  vars?: Record<string, string>;
  fils?: Fils;
  /** An amount in the other currency, in minor units. */
  other?: { code: string; minor: bigint };
  total?: boolean;
}

export interface Explain { title: string; lines: ExLine[];
  rules: string[] }

/** A rate for the screen: 2 places from 1, 4 below 1 (not an amount). */
export function rateText(micro: bigint): string {
  const places = micro >= 1_000_000n ? 2 : 4;
  const scale = 10n ** BigInt(6 - places);
  const n = micro / scale;
  const unit = 10n ** BigInt(places);
  return `${String(n / unit)}.${String(n % unit).padStart(places, "0")}`;
}

export function explainOf(p: Priced, net: Fils | null,
  kind: "amount" | "converted"): Explain {
  const sp = p.split;
  if (kind === "amount") {
    if (sp.mode === "fixed" || net === null) {
      return { title: "ex.amount", rules: ["ex.amountRule", "ex.asRead"],
        lines: [{ key: sp.mode === "fixed" ? "ex.fixed" : "ex.noNet",
          ...(p.amount === null ? {} : { fils: p.amount }), total: true }] };
    }
    return { title: "ex.amount", rules: ["ex.amountRule", "ex.asRead"],
      lines: [{ key: "ex.net", fils: net },
        { key: "ex.pct", vars: { pct: `${String((sp.bps ?? 0) / 100)}%` } },
        { key: "ex.amountIs", ...(p.amount === null ? {}
          : { fils: p.amount }), total: true }] };
  }
  const cv = p.conv;
  if (cv === null || p.quote === null) {
    return { title: "ex.converted", rules: ["ex.convRule", "ex.asRead"],
      lines: [{ key: "ex.noQuote" }] };
  }
  return { title: "ex.converted", rules: ["ex.convRule", "ex.asRead"],
    lines: [{ key: "ex.convAmount", fils: cv.gross },
      { key: "ex.convFee", fils: cv.fee },
      { key: "ex.convBase", fils: cv.base },
      { key: "ex.convRate", vars: { rate: rateText(cv.rateMicro),
        cur: sp.currency } },
      { key: "ex.convOut", other: { code: sp.currency, minor: cv.out },
        total: true }] };
}
