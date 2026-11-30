import { fils } from "@payroll/engine";
import { count, money, text, type Explanation }
  from "../../components/explain/types";
import { formatDate } from "../../i18n/format";
import { divRound, tenthsText, type Dept, type Hire } from "./model";
import type { Say } from "./words";

const rule = (say: Say, key: string) => ({ text: say(key),
  status: "unsourced" as const, statusLabel: say("expl.status"),
  citation: null });

const heads = (say: Say, d: Dept) => ({ label: say("expl.heads"),
  value: count(d.heads, String(d.heads)), from: say("expl.fromHeads") });

/** Cost per head: the payroll's month, times twelve, over the heads. */
export function costExplain(say: Say, d: Dept): Explanation {
  const annual = fils(d.monthly * 12n);
  return { id: `hiroi:cost:${d.id}`, title: say("expl.cost"),
    subject: d.name, summary: say("expl.rule1"),
    result: { label: say("expl.cost"), value: money(d.costPerHead!) },
    inputs: [{ label: say("expl.monthly"), value: money(d.monthly),
      from: say("expl.fromPay") }, heads(say, d)],
    rules: [rule(say, "expl.rule1")],
    steps: [{ text: say("expl.monthly"), value: money(d.monthly) },
      { text: say("expl.costSum"), value: money(annual) },
      { text: say("expl.costDiv", { heads: d.heads }),
        value: money(d.costPerHead!) }],
    notComputed: [], scope: say("expl.scope") };
}

const from = (say: Say, d: Dept, lang: "en" | "ar"): string =>
  d.revenue?.from === "entered" ? say("expl.fromEntered",
    { date: formatDate(d.revenue.on, lang) }) : say("expl.fromPort");

/** Revenue per head: the given revenue over the heads. */
export function revExplain(say: Say, d: Dept, lang: "en" | "ar")
  : Explanation {
  return { id: `hiroi:rev:${d.id}`, title: say("expl.rev"),
    subject: d.name, summary: say("expl.rule2"),
    result: { label: say("expl.rev"), value: money(d.revenuePerHead!) },
    inputs: [{ label: say("expl.revenue"), value: money(d.revenue!.fils),
      from: from(say, d, lang) }, heads(say, d)],
    rules: [rule(say, "expl.rule2")],
    steps: [{ text: say("expl.revenue"), value: money(d.revenue!.fils) },
      { text: say("expl.revDiv", { heads: d.heads }),
        value: money(d.revenuePerHead!) }],
    notComputed: [say("expl.not1")], scope: say("expl.scope") };
}

/** The payback estimate, every input and each line of the arithmetic. */
export function payExplain(say: Say, h: Hire, d: Dept,
  lang: "en" | "ar"): Explanation {
  const rph = h.revenuePerHead!;
  const n = tenthsText(h.tenths!);
  return { id: `hiroi:pay:${h.id}`, title: say("expl.pay"),
    subject: `${h.title}, ${h.deptName}`, summary: say("expl.rule3"),
    result: { label: say("expl.pay"), value: text(
      say("hire.months", { n })) },
    inputs: [{ label: say("expl.annual"), value: money(h.annual),
      from: say("expl.fromHire") },
    { label: say("expl.revenue"), value: money(d.revenue!.fils),
      from: from(say, d, lang) }, heads(say, d),
    { label: say("expl.revHead"), value: money(rph),
      from: say("expl.rev") }],
    rules: [rule(say, "expl.rule3"), rule(say, "expl.rule2")],
    steps: [{ text: say("expl.revHead"), value: money(rph) },
      { text: say("expl.payStep1"), value: money(fils(divRound(rph, 12n))) },
      { text: say("expl.annual"), value: money(h.annual) },
      { text: say("expl.payStep2"), value: text(say("expl.payResult",
        { n })) }],
    notComputed: [say("expl.not1"), say("expl.not2")],
    scope: say("expl.scope") };
}
