import type { Bill } from "../payables/model";
import type { Explanation, ExplainStep } from
  "../components/explain/types";
import type { AgeBill, AgeBucket, AgeRow } from "./ageing-rows";
import { money, type RepCtx } from "./report-ctx";
import type { WordKey } from "./words";

/**
 * The working behind each ageing figure: the rule in words, the bills
 * it is made of (each with its address in Payables) and the sum.
 * Amounts and days only, never a judgement of a supplier.
 */
export type AgeFigure = AgeBucket | "total" | "oldest";

export const AGE_COL: Record<AgeBucket | "total" | "oldest", WordKey> = {
  notDue: "age.col.notDue", d30: "age.col.d30", d60: "age.col.d60",
  d90: "age.col.d90", over90: "age.col.over90", noDue: "age.col.noDue",
  total: "age.col.total", oldest: "age.col.oldest",
};

const RULE: Record<AgeFigure, WordKey> = {
  notDue: "age.x.rule.notDue", d30: "age.x.rule.d30",
  d60: "age.x.rule.d60", d90: "age.x.rule.d90",
  over90: "age.x.rule.over90", noDue: "age.x.rule.noDue",
  total: "age.x.rule.total", oldest: "age.x.rule.oldest",
};

/** Days in words: "1 day", "12 days". */
export const daysText = (c: RepCtx, n: number): string =>
  n === 1 ? c.say("age.day") : c.say("age.days", { n });

/** The oldest overdue figure in words, "None overdue" when none. */
export const oldestText = (c: RepCtx, r: AgeRow): string =>
  r.oldest === null ? c.say("age.noneLate") : daysText(c, r.oldest);

/** One bill as a line of the working. */
export function billLine(c: RepCtx, x: AgeBill): string {
  if (x.daysLate === null) {
    return c.say("age.x.billNoDue", { number: x.bill.number });
  }
  return c.say("age.x.bill", { number: x.bill.number,
    due: c.day(x.bill.dueDate), late: x.daysLate > 0
      ? c.say("age.x.late", { n: x.daysLate }) : c.say("age.x.notLate") });
}

/** The bills a figure is made of. */
export function billsOf(r: AgeRow, f: AgeFigure): AgeBill[] {
  if (f === "total") return r.bills;
  if (f === "oldest") {
    return r.bills.filter((x) => x.daysLate !== null && x.daysLate > 0);
  }
  return r.bills.filter((x) => x.bucket === f);
}

const orNothing = (c: RepCtx, xs: ExplainStep[]): ExplainStep[] =>
  xs.length === 0 ? [{ text: c.say("age.x.nothing") }] : xs;

function steps(c: RepCtx, r: AgeRow, f: AgeFigure): ExplainStep[] {
  const bills = billsOf(r, f);
  if (f === "oldest") {
    return bills.map((x) => ({ text: billLine(c, x) }));
  }
  if (bills.length === 0) return [];
  const sum = f === "total" ? r.total : r.by[f];
  return [...bills.map((x): ExplainStep => ({ text: billLine(c, x),
    op: "add", value: { kind: "money", fils: money(x.owed) } })),
  { text: c.say("age.total"), op: "total",
    value: { kind: "money", fils: money(sum) } }];
}

const subjectOf = (c: RepCtx, r: AgeRow): string =>
  r.supplierId === "" ? c.say("age.x.all") : r.name;

const fromOf = (c: RepCtx, b: Bill): string =>
  c.say("age.x.from", { number: b.number || b.id });

export function explainAge(c: RepCtx, r: AgeRow, f: AgeFigure)
  : Explanation {
  const title = c.say(AGE_COL[f]);
  const rule = c.say(RULE[f], { date: c.day(c.today) });
  return {
    id: `purchase:age:${f}:${r.supplierId === "" ? "all" : r.supplierId}`,
    title, subject: subjectOf(c, r), summary: rule,
    result: { label: title, value: f === "oldest"
      ? { kind: "text", text: oldestText(c, r) }
      : { kind: "money", fils: money(f === "total" ? r.total : r.by[f]) } },
    // The oldest figure is a count of days, so its inputs are each
    // overdue bill's days past due, not its amount.
    inputs: billsOf(r, f).map((x) => ({ label: x.bill.number,
      value: f === "oldest"
        ? { kind: "text", text: daysText(c, x.daysLate ?? 0) }
        : { kind: "money", fils: money(x.owed) },
      from: fromOf(c, x.bill) })),
    rules: [{ text: rule, status: "convention", statusLabel: null,
      citation: c.say("age.x.cite") }],
    steps: orNothing(c, steps(c, r, f)),
    notComputed: [c.say("age.x.not")],
    scope: c.say("age.x.scope", { date: c.day(c.today) }),
  };
}

/** The count of bills not yet owed (draft or waiting for sign-off). */
export function explainWaiting(c: RepCtx, ws: readonly Bill[])
  : Explanation {
  const title = c.say("age.x.waiting");
  const words = (n: number): string => String(n);
  return {
    id: "purchase:age:waiting", title, subject: c.say("age.x.all"),
    summary: c.say("age.x.rule.waiting"),
    result: { label: title, value: { kind: "count", n: ws.length,
      text: words(ws.length) } },
    inputs: ws.map((b) => ({ label: b.number || b.id,
      value: { kind: "text", text: c.say(b.state === "draft"
        ? "age.x.draft" : "age.x.toSign") }, from: fromOf(c, b) })),
    rules: [{ text: c.say("age.x.rule.waiting"), status: "convention",
      statusLabel: null, citation: c.say("age.x.cite") }],
    steps: orNothing(c, ws.length === 0 ? [] : [
      ...ws.map((b): ExplainStep => ({ text: c.say("age.x.waitingBill", {
        number: b.number || b.id, state: c.say(b.state === "draft"
          ? "age.x.draft" : "age.x.toSign") }), op: "add",
      value: { kind: "count", n: 1, text: "1" } })),
      { text: c.say("age.total"), op: "total", value: { kind: "count",
        n: ws.length, text: words(ws.length) } }]),
    notComputed: [c.say("age.x.not")],
    scope: c.say("age.x.scope", { date: c.day(c.today) }),
  };
}
