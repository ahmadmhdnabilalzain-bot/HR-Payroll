import { fils, VAT_PACKS, type Fils, type TraceLine } from "@payroll/engine";
import {
  count,
  money,
  text,
  type ExplainStep,
  type Explanation,
} from "../components/explain/types";
import type { VatLine } from "./lines";
import type { PortalBox } from "./model";
import { rulesOf } from "./rules";
import { docsInBox, traceOfBox, type VatDoc, type VatView } from "./vat";
import type { Say } from "./words";

/**
 * The explain drawer of each row of the VAT return: the documents that
 * made it (or the boxes it adds up), the rules the engine's trace names
 * with their source and status from the rule pack, and what the return
 * leaves out. Figures stay in fils, so Hide amounts masks them.
 */
export interface Ctx {
  say: Say;
  lang: "en" | "ar";
  who: (id: string) => string;
  day: (iso: string) => string;
  period: string;
}

const B = (x: bigint): Fils => fils(x);

/** The label of a document: a customer and invoice or credit note, or
 * a supplier and bill. */
export const docLabel = (d: VatDoc, _say: Say): string => d.what;

/** The engine's not-computed lines in the reader's words. */
const NC: Readonly<Record<string, string>> = {
  "Additional Reporting Requirements section (not read)": "nc.arr",
  ["Tax refunds to tourists and imported goods figures come from the " +
    "FTA; they are entered, not computed"]: "nc.portal",
  "tax loss relief and carry-forward": "nc.loss",
  "qualifying free zone person rates": "nc.qfzp",
  "tax group consolidation": "nc.group",
  "late filing and payment penalties": "nc.penalties",
};

/** The engine's not-computed lines in the reader's words (an unknown
 * line is shown as the engine wrote it, never dropped). */
export function ncWords(list: readonly string[], say: Say): string[] {
  return list.map((x) => NC[x] === undefined ? x : say(NC[x]));
}

function vatOfDoc(d: VatDoc, box: string): bigint | null {
  if (box === "4" || box === "5") return BigInt(d.net);
  if (box === "9" || box === "10") {
    if (d.claim === null || d.treatment === "undecided") return null;
    return d.claim === "full" ? BigInt(d.vat) : 0n;
  }
  return BigInt(d.vat);
}

function docSteps(v: VatView, l: VatLine, c: Ctx): ExplainStep[] {
  const docs = docsInBox(v, l.box, l.emirate ?? undefined);
  if (docs.length === 0) return [{ text: c.say("ex.noDocs") }];
  const each = docs.map((d) => ({ d, x: vatOfDoc(d, l.box) }));
  const sum = each.every((e) => e.x !== null);
  const steps: ExplainStep[] = each.map(({ d, x }) => ({
    text: `${docLabel(d, c.say)}, ${c.day(d.date)}${x === null
      ? `: ${c.say("claim.undecided")}` : ""}`,
    ...(x === null ? {} : { value: money(B(x)),
      ...(sum ? { op: d.credit ? "less" as const : "add" as const }
        : {}) }) }));
  const head = l.vat ?? l.amount;
  if (sum && head !== null) {
    steps.push({ text: c.say("ex.total"), value: money(head),
      op: "total" });
  }
  return steps;
}

function portalSteps(v: VatView, box: PortalBox, c: Ctx): ExplainStep[] {
  const e = v.portal[box];
  if (e.kind === "not-entered") return [{ text: c.say("ex.portalWait") }];
  const by = c.say("ex.portalBy", { name: c.who(e.by), date: c.day(e.on) });
  if (e.kind === "none") return [{ text: c.say("ex.portalNone") },
    { text: by }];
  return [{ text: c.say("ex.portalAmount"), value: money(B(
    BigInt(e.amount))) }, { text: c.say("ex.portalVat"),
    value: money(B(BigInt(e.vat))) }, { text: by }];
}

/** Box 12 to 14: the figures they add up, from the engine. */
function totalSteps(v: VatView, box: string, c: Ctx): ExplainStep[] {
  const r = v.result;
  const f8 = r.boxes["8"];
  const f11 = r.boxes["11"];
  if (r.status !== "complete") return [{ text: c.say("ex.blocked") }];
  const pair = (a: string, x: Fils | null, b: string, y: Fils | null,
    sign: "add" | "less", res: Fils | null): ExplainStep[] => [
    { text: a, value: money(x ?? B(0n)), op: "add" },
    { text: b, value: money(y ?? B(0n)), op: sign },
    { text: c.say("ex.total"), value: money(res ?? B(0n)), op: "total" }];
  if (box === "12") return pair(c.say("ex.vat8"), f8.vat, c.say("ex.adj8"),
    f8.adjustment, "add", r.box12);
  if (box === "13") return pair(c.say("ex.vat11"), f11.vat,
    c.say("ex.adj11"), f11.adjustment, "add", r.box13);
  if (box === "14") return pair(c.say("ex.box12"), r.box12,
    c.say("ex.box13"), r.box13, "less", r.box14);
  return [{ text: c.say(`ex.sum${box}`) }];
}

function stepsOf(v: VatView, l: VatLine, c: Ctx): ExplainStep[] {
  if (l.portal) return portalSteps(v, l.box as PortalBox, c);
  if (["8", "11", "12", "13", "14", "15"].includes(l.box)) {
    return totalSteps(v, l.box, c);
  }
  return docSteps(v, l, c);
}

const boxName = (l: VatLine, say: Say): string => l.emirate === null
  ? say("box.title", { n: l.box, label: say(`box.${l.box}`) })
  : say("box.titleE", { n: l.box, label: say(`box.${l.box}`),
    e: say(`em.${l.emirate}`) });

export function lineExplain(v: VatView, l: VatLine, c: Ctx)
  : Explanation {
  const head = l.vat ?? l.amount;
  const t: TraceLine | undefined = traceOfBox(v, l.box);
  const docs = docsInBox(v, l.box, l.emirate ?? undefined);
  return {
    id: `tax:vat:${v.key}:${l.id}`,
    title: boxName(l, c.say),
    subject: c.period,
    summary: c.say(`sum.${l.status}`),
    result: { label: c.say(l.vat !== null ? "col.vat" : "col.amount"),
      value: head === null ? text(c.say(`st.${l.status}`))
        : money(head) },
    inputs: [...(l.portal ? [] : [{ label: c.say("in.docs"),
      value: count(docs.length, c.say("in.docsN", { n: docs.length })),
      from: c.say(Number(l.box) >= 9 ? "from.bills" : "from.invoices") }]),
    // Box 12 is the output VAT the ledger holds in 2310 for the period;
    // the return is ready only when the documents agree with it (s3).
    ...(l.box === "12" ? [{ label: c.say("in.output2310"),
      value: money(fils(v.output.ledger)), from: c.say("from.ledger") }]
      : [])],
    rules: t === undefined ? [] : rulesOf(t.rules, VAT_PACKS,
      v.period.end, c.say, c.lang),
    steps: stepsOf(v, l, c),
    notComputed: ncWords(v.result.notComputed, c.say),
    scope: c.say("scope.vat"),
  };
}

/** The due date's working: period end, the pack's days, the roll. */
export function dueExplain(v: VatView, c: Ctx): Explanation {
  return {
    id: `tax:vat:${v.key}:due`,
    title: c.say("due.title"),
    subject: c.period,
    summary: c.say("due.sum"),
    result: { label: c.say("due.label"), value: text(c.day(v.due.dueDate)) },
    inputs: [{ label: c.say("due.end"), value: text(c.day(v.period.end)),
      from: c.say("from.period") }],
    rules: rulesOf(v.dueTrace.rules, VAT_PACKS, v.period.end, c.say,
      c.lang),
    steps: [{ text: c.say("due.step1", { date: c.day(v.due.unrolledDate) }) },
      { text: c.say(v.due.rolled ? "due.rolled" : "due.notRolled") }],
    notComputed: [c.say("nc.holidays")],
    scope: c.say("scope.vat"),
  };
}
