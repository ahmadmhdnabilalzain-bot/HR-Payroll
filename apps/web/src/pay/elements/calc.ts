import {
  elementForMonth,
  FREQUENCY_MONTHS,
  fils,
  pct,
  type Allowance,
  type AllowanceKind,
  type ElementMonth,
  type Fils,
} from "@payroll/engine";
import { money, text, type Explanation, type ExplainStep }
  from "../../components/explain/types";
import { ruleOf, spanOf, type PayElementRec } from "./model";
import type { Restructure } from "./people";
import type { Say } from "./words";

/**
 * The bridge from a pay element record to the engine and to the
 * explain drawer. Pure: every figure comes from `elementForMonth`; the
 * drawer's steps are rebuilt here in the reader's language from the
 * same numbers.
 */
export interface DueLine { rec: PayElementRec; month: ElementMonth }

/** The engine's answer for one record in one month. */
export const monthOf = (r: PayElementRec, month: string): ElementMonth =>
  elementForMonth(r.id, r.label, ruleOf(r), spanOf(r), month,
    r.unitsX100);

/** Every element that pays something in `month`, in id order. */
export function dueIn(items: readonly PayElementRec[], month: string)
  : DueLine[] {
  return items.map((rec) => ({ rec, month: monthOf(rec, month) }))
    .filter((x) => x.month.due)
    .sort((a, b) => a.rec.id.localeCompare(b.rec.id));
}

const SPLIT_KIND: Readonly<Record<string, AllowanceKind>> = {
  housing: "housing", transport: "conveyance" };

/** What a due line adds to the payslip as allowance lines (none for a
 * split, which restructures pay instead). */
export function addOf(d: DueLine): Allowance[] {
  if (d.rec.kind === "basic-from-gross") return [];
  return [{ code: d.rec.id, kind: d.rec.kind === "air-ticket" ? "passage"
    : "other", monthly: d.month.amount }];
}

/** A split's basic and allowances, replacing the contract's. */
export function restructureOf(d: DueLine): Restructure | null {
  if (d.rec.kind !== "basic-from-gross") return null;
  const [basic, ...rest] = d.month.lines;
  return { basic: basic?.amount ?? fils(0n),
    allowances: rest.map((l) => ({ code: l.code,
      kind: SPLIT_KIND[l.code] ?? "other", monthly: l.amount })) };
}

/** One line describing when and how the element pays. */
export function scheduleOf(say: Say, r: PayElementRec,
  month: (ym: string) => string): string {
  switch (r.kind) {
    case "recurring": return say("sched.recurring", {
      freq: say(`freq.${r.frequency}`), start: month(r.start) });
    case "unit": return say("sched.unit", { units: r.unitsX100 / 100,
      unit: r.unit });
    case "air-ticket": return say("sched.air-ticket", {
      freq: say(`freq.${r.every}`), mode: say(`mode.${r.mode}`) });
    case "basic-from-gross": return say("sched.basic-from-gross", {
      split: r.parts.map((p) => `${p.label} ${pct(p.bps)}`).join(", ") });
  }
}

function steps(say: Say, r: PayElementRec, m: ElementMonth,
  month: string): ExplainStep[] {
  const total: ExplainStep = { text: say("x.step.total", { month }),
    value: money(m.amount) };
  const v = (f: Fils) => money(f);
  switch (r.kind) {
    case "recurring":
      return [{ text: say("x.step.each"), value: v(fils(BigInt(r.amount))) },
        total];
    case "unit":
      return [{ text: say("x.step.rate", { unit: r.unit }),
        value: v(fils(BigInt(r.amount))) },
      { text: say("x.step.units", { units: r.unitsX100 / 100 }),
        value: money(m.amount) }, total];
    case "air-ticket": {
      const n = FREQUENCY_MONTHS[r.every];
      const k = (Number(r.start.slice(0, 4)) * 12 +
        Number(r.start.slice(5)));
      const at = Number(month.slice(0, 4)) * 12 + Number(month.slice(5));
      const place = ((at - k) % n + n) % n;
      const line: ExplainStep = r.mode === "in-month"
        ? { text: say("x.step.inMonth"), value: money(m.amount) }
        : place === n - 1 ? { text: say("x.step.last", { n }),
          value: money(m.amount) }
        : { text: say("x.step.spread", { k: place + 1, n }),
          value: money(m.amount) };
      return [{ text: say("x.step.ticket"), value: v(fils(BigInt(
        r.amount))) }, line, total];
    }
    case "basic-from-gross":
      return [{ text: say("x.step.gross"), value: v(fils(BigInt(
        r.amount))) },
      ...m.lines.map((l, i): ExplainStep => {
        const p = r.parts[i];
        const label = l.label;
        return { text: say(i === m.lines.length - 1 ? "x.step.rest"
          : "x.step.part", { label, pct: pct(p?.bps ?? 0) }),
        value: money(l.amount) };
      })];
  }
}

function summaryOf(say: Say, r: PayElementRec, month: string,
  fmt: (ym: string) => string): string {
  switch (r.kind) {
    case "recurring": return say("x.summary.due", { label: r.label,
      freq: say(`freq.${r.frequency}`), start: fmt(r.start), month });
    case "unit": return say("x.summary.unit", { month });
    case "air-ticket": return say("x.summary.ticket", {
      freq: say(`freq.${r.every}`), mode: say(`mode.${r.mode}`) });
    case "basic-from-gross": return say("x.summary.split");
  }
}

/** The explain drawer for one element in one month. */
export function elementExplanation(say: Say, r: PayElementRec,
  m: ElementMonth, ym: string, subject: string,
  fmt: (ym: string) => string): Explanation {
  const month = fmt(ym);
  return {
    id: `payelement:${r.id}:${ym}`,
    title: `${r.label} (${say(`kind.${r.kind}`)})`,
    subject,
    summary: summaryOf(say, r, month, fmt),
    result: { label: say("x.step.total", { month }),
      value: money(m.amount) },
    inputs: [
      { label: say("page.kind"), value: text(say(`kind.${r.kind}`)),
        from: say("x.record") },
      { label: say("page.schedule"), value: text(scheduleOf(say, r, fmt)),
        from: say("x.record") },
      { label: say("page.from"), value: text(fmt(r.start)),
        from: say("x.record") },
    ],
    rules: [
      { text: say("x.config"), status: "convention",
        statusLabel: null, citation: null },
      { text: say("x.rounding"), status: "convention",
        statusLabel: say("x.convention"), citation: null },
    ],
    steps: steps(say, r, m, month),
    notComputed: [],
    scope: say("x.scope"),
  };
}
