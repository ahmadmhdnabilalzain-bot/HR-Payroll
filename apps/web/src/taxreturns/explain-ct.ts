import { CT_PACKS, fils, type Fils } from "@payroll/engine";
import {
  count,
  money,
  text,
  type ExplainStep,
  type Explanation,
} from "../components/explain/types";
import { traceOf, type AcctSum, type CtView } from "./ct";
import { CT_EXPENSE, CT_PAYABLE, type Provision } from "./provision";
import { salesIn } from "./sales";
import type { Ctx } from "./explain-vat";
import { ncWords } from "./explain-vat";
import { rulesOf } from "./rules";

/**
 * The rows of the corporate tax workings and the explain drawer of
 * each: the income and expense accounts of the posted ledger (accounting
 * profit to date), the adjustments with their notes and sources, taxable
 * income, the two bands, small business relief, tax after relief, the
 * provision and the due date. Rules and their sources come from the
 * engine's trace and the corporate tax rule pack.
 */
export type CtStatus = "computed" | "entered" | "not-assessed" | "total";

export interface CtLine {
  id: string;
  label: string;
  value: Fils | null;
  /** Shown instead of an amount (a date, the relief's status). */
  words: string | null;
  status: CtStatus;
  sign: "add" | "less" | null;
  ex: Explanation;
}

const B = (x: bigint): Fils => fils(x);

function base(v: CtView, id: string, title: string, c: Ctx,
  trace: string | null): Omit<Explanation, "summary" | "result" |
  "steps"> {
  const t = trace === null ? undefined : traceOf(v, trace);
  return { id: `tax:ct:${v.key}:${id}`, title, subject: c.period,
    inputs: [], rules: t === undefined ? [] : rulesOf(t.rules, CT_PACKS,
      v.period.end, c.say, c.lang),
    notComputed: ncWords(v.result.notComputed, c.say),
    scope: c.say("scope.ct") };
}

function acctLine(v: CtView, a: AcctSum, kind: "income" | "expense",
  c: Ctx): CtLine {
  const name = a.account === undefined ? a.code
    : `${a.code} ${c.lang === "ar" ? a.account.nameAr : a.account.name}`;
  return { id: `${kind}:${a.code}`, label: name, value: B(a.amount),
    words: null, status: "computed", sign: kind === "income" ? "add"
      : "less", ex: { ...base(v, `${kind}:${a.code}`, name, c, null),
      summary: c.say(`ct.sum.${kind}`),
      result: { label: c.say("col.amount"), value: money(B(a.amount)) },
      inputs: [{ label: c.say("in.journals"), value: count(a.journals,
        c.say("in.journalsN", { n: a.journals })),
      from: c.say("from.ledger") }],
      steps: [{ text: c.say("ct.step.acct", { from: c.day(v.period.start),
        to: c.day(v.asOf) }), value: money(B(a.amount)) }] } };
}

function profitSteps(v: CtView, c: Ctx): ExplainStep[] {
  return [
    ...v.income.map((a): ExplainStep => ({ text: a.code,
      value: money(B(a.amount)), op: "add" })),
    ...v.expenses.map((a): ExplainStep => ({ text: a.code,
      value: money(B(a.amount)), op: "less" })),
    { text: c.say("ct.profit"), value: money(B(v.profit)), op: "total" },
  ];
}

function taxableSteps(v: CtView, c: Ctx): ExplainStep[] {
  const pre = v.adjs.reduce((n, a) => a.effect === "add"
    ? n + BigInt(a.amount) : n - BigInt(a.amount), v.profit);
  const ops = pre >= 0n;
  const step = (t: string, x: bigint, op: "add" | "less"): ExplainStep =>
    ({ text: t, value: money(B(x)), ...(ops ? { op } : {}) });
  const out = [step(c.say("ct.profit"), v.profit, "add"),
    ...v.adjs.map((a) => step(a.label, BigInt(a.amount),
      a.effect === "add" ? "add" : "less"))];
  if (ops) {
    out.push({ text: c.say("ct.taxable"),
      value: money(v.result.taxableIncome), op: "total" });
  } else out.push({ text: c.say("ct.lossShown") });
  return out;
}

/** The provision row: its two accounts and, once signed, its journal. */
function provisionLine(v: CtView, c: Ctx, p: Provision): CtLine {
  const amount = p.kind === "open" || p.kind === "waiting" ||
    p.kind === "signed" ? p.amount : null;
  const state = c.say(`ct.prov.${p.kind}`);
  const journal = p.kind === "signed" && p.number !== null ? p.number
    : state;
  const ex = base(v, "prov", c.say("ct.prov.title"), c, null);
  return {
    id: "prov", label: c.say("ct.prov.title"),
    value: amount === null ? null : B(amount), words: state,
    status: "total", sign: null,
    ex: { ...ex, summary: c.say("ct.sum.prov"),
      result: { label: c.say("ct.prov.title"), value: amount === null
        ? text(state) : money(B(amount)) },
      inputs: [
        { label: c.say("ct.prov.dr"), value: text(CT_EXPENSE),
          from: c.say("from.ledger") },
        { label: c.say("ct.prov.cr"), value: text(CT_PAYABLE),
          from: c.say("from.ledger") },
        { label: c.say("ct.prov.journal"), value: text(journal),
          from: c.say("from.ledger") },
      ],
      steps: [{ text: state }] },
  };
}

function line(v: CtView, c: Ctx, id: string, label: string,
  value: Fils | null, steps: ExplainStep[], trace: string | null,
  more: Partial<CtLine> = {}): CtLine {
  return { id, label, value, words: null, status: "computed", sign: null,
    ...more, ex: { ...base(v, id, label, c, trace),
      summary: c.say(`ct.sum.${id.split(":")[0] ?? id}`),
      result: { label, value: value === null
        ? text(more.words ?? c.say("st.not-assessed")) : money(value) },
      steps } };
}

function reliefLines(v: CtView, c: Ctx): CtLine[] {
  const r = v.result;
  const words = c.say(`sbr.${r.sbr.status}`);
  const why = r.sbr.reasons.map((x) => ({ text: c.say(`sbr.why.${x}`) }));
  return [
    line(v, c, "sbr", c.say("ct.sbr"), null, [{ text: words }, ...why],
      "ct.sbr", { words, status: r.sbr.status === "not-assessed"
        ? "not-assessed" : "entered" }),
    line(v, c, "after", c.say("ct.after"), r.taxAfterRelief,
      [{ text: c.say("ct.before"), value: money(r.taxBeforeRelief) },
        { text: words }], "ct.sbr", { status: r.taxAfterRelief === null
        ? "not-assessed" : "total" }),
  ];
}

/** The sales register beside the ledger tie: its total, and the
 * difference to the ledger's income. Comparison only, never booked. */
function registerLines(v: CtView, c: Ctx): CtLine[] {
  const rows = salesIn(v.period.start, v.asOf).length;
  const reg = line(v, c, "reg", c.say("ct.reg.title"), B(v.register),
    [{ text: c.say("ct.reg.step", { from: c.day(v.period.start),
      to: c.day(v.asOf) }), value: money(B(v.register)) }], null,
    { status: "computed" });
  reg.ex.inputs = [{ label: c.say("ct.reg.rows"),
    value: count(rows, c.say("ct.reg.rowsN", { n: rows })),
    from: c.say("from.register") }];
  const diff = v.register - v.incomeTotal;
  return [reg, line(v, c, "regdiff", c.say("ct.reg.diff"), B(diff), [
    { text: c.say("ct.reg.diffA"), value: money(B(v.register)),
      op: "add" },
    { text: c.say("ct.reg.diffB"), value: money(B(v.incomeTotal)),
      op: "less" },
    { text: c.say("ct.reg.diffC"), value: money(B(diff)), op: "total" },
  ], null, { status: "computed" })];
}

/** Every row of the corporate tax workings, in order. */
export function ctLines(v: CtView, c: Ctx, prov: Provision):
  CtLine[] {
  const r = v.result;
  return [
    ...v.income.map((a) => acctLine(v, a, "income", c)),
    ...v.expenses.map((a) => acctLine(v, a, "expense", c)),
    line(v, c, "profit", c.say("ct.profit"), B(v.profit),
      profitSteps(v, c), null, { status: "total" }),
    ...registerLines(v, c),
    ...v.adjs.map((a) => line(v, c, `adj:${a.id}`, a.label,
      B(BigInt(a.amount)), [{ text: c.say(`ct.adj.${a.effect}`, {
        name: c.who(a.by), date: c.day(a.on) }) }, { text: a.note },
        { text: a.source }],
      null, { status: "entered", sign: a.effect === "add" ? "add"
        : "less" })),
    line(v, c, "taxable", c.say("ct.taxable"), r.taxableIncome,
      taxableSteps(v, c), "ct.taxable-income", { status: "total" }),
    ...(r.periodLoss > 0n ? [line(v, c, "loss", c.say("ct.loss"),
      r.periodLoss, [{ text: c.say("ct.lossShown") }],
      "ct.taxable-income")] : []),
    line(v, c, "zero", c.say("ct.zero"), r.zeroBandPortion,
      [{ text: c.say("ct.zeroStep") }], "ct.zero-band"),
    line(v, c, "main", c.say("ct.main"), r.mainBandPortion,
      [{ text: c.say("ct.mainStep") }], "ct.main-band"),
    line(v, c, "before", c.say("ct.before"), r.taxBeforeRelief,
      [{ text: c.say("ct.beforeStep") }], "ct.main-band",
      { status: "total" }),
    ...reliefLines(v, c),
    // Not available in this book: no amount and no account name shown.
    ...(prov.kind === "not-available" ? [] : [provisionLine(v, c, prov)]),
    line(v, c, "due", c.say("ct.due"), null,
      [{ text: c.say("ct.dueStep", { date: c.day(v.period.end) }) }],
      "ct.due-date", { words: c.day(r.dueDate) }),
  ];
}
