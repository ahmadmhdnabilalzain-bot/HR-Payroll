import { count, text, type Explanation } from "../components/explain";
import { span } from "./bits";
import type { DeskSettings, Priority, SlaPolicy } from "./model";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";

const rule = (desk: Desk, t: string) => ({ text: t,
  status: "convention" as const, statusLabel: null,
  citation: desk.say("core.ex.from") });

/** How a new ticket finds its queue, priority and person. */
export function routeExplain(desk: Desk, key: string): Explanation {
  const { say } = desk;
  const n = desk.w.queues.length;
  return {
    id: `hd-route-${key}`, title: say("set.how.title"),
    subject: say("set.title"), summary: say("set.how.summary"),
    result: { label: say("set.how.result"),
      value: text(say("set.how.resultVal")) },
    inputs: [{ label: say("set.how.queues"),
      value: count(n, say("set.how.queueCount", { n })),
      from: say("core.ex.from") }],
    rules: (["set.how.r1", "set.how.r2", "set.how.r3", "set.how.r4"] as
      WordKey[]).map((k) => rule(desk, say(k))),
    steps: [{ text: say("set.how.step1") }, { text: say("set.how.step2") }],
    notComputed: [], scope: say("core.ex.scope"),
  };
}

/** One target of a policy: what it is and how its time is counted. */
export function targetExplain(desk: Desk, pol: SlaPolicy, pr: Priority,
  kind: "first" | "resolve"): Explanation {
  const { say } = desk;
  const tg = pol.targets[pr];
  const first = span(desk, tg.firstMin), res = span(desk, tg.resolveMin);
  const min = kind === "first" ? tg.firstMin : tg.resolveMin;
  const name = say(kind === "first" ? "core.sla.first" : "core.sla.resolve");
  const priority = say(`core.pr.${pr}` as WordKey);
  const always = pol.calendar === "always";
  return {
    id: `hd-target-${pol.id}-${pr}-${kind}`, title: say("set.p.ex.title"),
    subject: `${pol.name[desk.lang]} · ${priority}`,
    summary: say("set.p.ex.summary", { priority, name:
      pol.name[desk.lang], first, res }),
    result: { label: name, value: count(min, span(desk, min)) },
    inputs: [{ label: say("set.p.ex.minutes"),
      value: count(min, say("core.mins", { n: min })),
      from: say("core.ex.from") }],
    rules: [rule(desk, say("set.p.ex.rule", {
      cal: say(always ? "core.ex.calAlways" : "core.ex.calBusiness"),
      days: say(always ? "set.p.ex.always" : "set.p.ex.hours") })),
    rule(desk, say("core.ex.rule3", { pct: desk.settings.warnPct }))],
    steps: [{ text: say("core.ex.policy", { name: pol.name[desk.lang],
      cal: say(always ? "core.ex.calAlways" : "core.ex.calBusiness") }) }],
    notComputed: [say("core.ex.left")], scope: say("core.ex.scope"),
  };
}

/** The working days, their length and the warning percent. */
export function hoursExplain(desk: Desk, set: DeskSettings,
  key: string): Explanation {
  const { say } = desk;
  const len = set.endMin - set.startMin;
  const hours = Math.round(len / 6) / 10;
  return {
    id: `hd-hours-${key}`, title: say("set.h.ex.title"),
    subject: say("set.h"), summary: say("set.h.ex.summary"),
    result: { label: say("set.h.ex.len"), value: count(len,
      say("set.h.perDay", { h: hours })) },
    inputs: [{ label: say("set.h.ex.days"), value: count(
      set.workDays.length, say("set.h.ex.daysVal",
        { n: set.workDays.length })), from: say("core.ex.from") },
    { label: say("set.h.warn"), value: count(set.warnPct,
      `${String(set.warnPct)}%`), from: say("core.ex.from") }],
    rules: (["set.h.ex.r1", "set.h.ex.r2", "set.h.ex.r3"] as WordKey[])
      .map((k) => rule(desk, say(k))),
    steps: [{ text: say("set.h.warnLine", { pct: set.warnPct }) }],
    notComputed: [say("core.ex.left")], scope: say("core.ex.scope"),
  };
}
