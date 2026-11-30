import type { Fils } from "@payroll/engine";
import { count, money, text, type Explanation }
  from "../components/explain/types";
import { PAY_DIVISOR } from "./model";
import type { PartRequest } from "./state";
import { daysText, timeText, type Say } from "./words";

/**
 * The explain drawer content of every part-day figure: the day
 * equivalent, the effect on the annual balance and the pay effect of
 * unpaid hours. Text arrives already in the reader's language.
 */
const rule = (t: string) => ({ text: t, status: "convention" as const,
  statusLabel: null, citation: null });

export function daysExplain(say: Say, who: string,
  r: Pick<PartRequest, "id" | "minutes" | "standard">, milli: number):
  Explanation {
  const value = count(milli / 1000, say("unit.days",
    { n: daysText(milli) }));
  return { id: `partleave:days:${r.id}`, title: say("ex.days.title"),
    subject: who, summary: say("ex.days.sum"),
    result: { label: say("ex.days.res"), value },
    inputs: [
      { label: say("ex.days.in.min"), from: say("ex.days.from.req"),
        value: text(timeText(say, r.minutes)) },
      { label: say("ex.days.in.std"), from: say("ex.days.from.pol"),
        value: text(timeText(say, r.standard)) }],
    rules: [rule(say("ex.days.rule"))],
    steps: [{ text: say("ex.days.step", { min: r.minutes,
      std: r.standard }), value }],
    notComputed: [], scope: say("ex.scope") };
}

export function balanceExplain(say: Say, who: string,
  r: Pick<PartRequest, "id" | "minutes" | "standard">, milli: number,
  left: number | null): Explanation {
  const value = count(milli / 1000, say("unit.days",
    { n: daysText(milli) }));
  return { id: `partleave:balance:${r.id}`, title: say("ex.bal.title"),
    subject: who, summary: say("ex.bal.sum"),
    result: { label: say("ex.bal.res"), value },
    inputs: left === null ? [] : [{ label: say("ex.bal.in.left"),
      from: say("ex.days.from.pol"), value: text(say("unit.days",
        { n: daysText(left) })) }],
    rules: [rule(say("ex.bal.rule"))],
    steps: [{ text: say("ex.days.step", { min: r.minutes,
      std: r.standard }), value }],
    notComputed: [say("ex.bal.not")], scope: say("ex.scope") };
}

export function payExplain(say: Say, who: string,
  r: Pick<PartRequest, "id" | "minutes" | "standard">, basic: Fils,
  effect: Fils): Explanation {
  const day = (basic / BigInt(PAY_DIVISOR)) as Fils;
  return { id: `partleave:pay:${r.id}`, title: say("ex.pay.title"),
    subject: who, summary: say("ex.pay.sum", { div: PAY_DIVISOR }),
    result: { label: say("ex.pay.res"), value: money(effect) },
    inputs: [
      { label: say("ex.pay.in.basic"), from: say("ex.pay.from.rec"),
        value: money(basic) },
      { label: say("ex.pay.in.div"), from: say("ex.pay.from.conv"),
        value: count(PAY_DIVISOR, String(PAY_DIVISOR)) },
      { label: say("ex.days.in.min"), from: say("ex.days.from.req"),
        value: text(timeText(say, r.minutes)) }],
    rules: [rule(say("ex.pay.rule"))],
    steps: [{ text: say("ex.pay.step.day"), value: money(day) },
      { text: say("ex.pay.step.cut"), value: money(effect) }],
    notComputed: [say("ex.pay.not")], scope: say("ex.scope") };
}
