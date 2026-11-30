import type {
  Condition,
  SkipReason,
  StepDef,
  Who,
} from "./types";
import type { Say, WfKey } from "./words";

/**
 * Plain words for the builder's rules, in either language: who a step
 * names, its condition, why a step was skipped, the whole rule step by
 * step, and the checks a route must pass before it is saved. Pure: the
 * caller passes the words, a money formatter and the names.
 */
export interface Words {
  say: Say;
  /** Formats fils as money text ("AED 1,000.00"). */
  money(fils: number): string;
  person(id: string): string;
  department(id: string): string;
}

export function whoText(w: Who, t: Words): string {
  return w.kind === "person" ? t.person(w.id)
    : t.say(`role.${w.id}` as WfKey);
}

export function condText(c: Condition, t: Words): string {
  if (c.kind === "department") {
    return t.say("c.dept", { dept: t.department(c.departmentId) });
  }
  return t.say(c.op === ">=" ? "c.ge" : "c.lt",
    { amount: t.money(c.fils) });
}

export function skipText(r: SkipReason, t: Words): string {
  switch (r.code) {
    case "amount-below":
    case "amount-not-below":
      return t.say(`skip.${r.code}`, { amount: t.money(r.amount),
        limit: t.money(r.limit) });
    case "department":
      return t.say("skip.department", { have: t.department(r.have),
        want: t.department(r.want) });
    default: return t.say(`skip.${r.code}`);
  }
}

/** One sentence per step: the rule as the builder holds it. */
export function ruleLines(steps: readonly StepDef[], t: Words): string[] {
  return steps.map((s, i) => {
    const who = whoText(s.who, t);
    const head = i === 0 ? t.say("rule.first", { who })
      : s.together ? t.say("rule.with", { who })
        : t.say("rule.then", { who });
    const parts = [head];
    if (s.condition !== null) {
      parts.push(t.say("rule.if", { cond: condText(s.condition, t) }));
    }
    if (s.escalate !== null) {
      parts.push(t.say("rule.esc", { days: s.escalate.days,
        who: whoText(s.escalate.to, t) }));
    }
    if (s.notify.length > 0) {
      parts.push(t.say("rule.notify", { names: s.notify.map((n) =>
        whoText(n, t)).join(", ") }));
    }
    return `${i + 1}. ${parts.join("; ")}.`;
  });
}

/** The first problem with a route, as a word key and its step. */
export interface Problem { key: WfKey; n: number }

function stepProblem(s: StepDef, n: number): Problem | null {
  if (s.who.id === "") return { key: "err.who", n };
  const c = s.condition;
  if (c?.kind === "amount" && !(c.fils > 0)) return { key: "err.amount", n };
  if (c?.kind === "department" && c.departmentId === "") {
    return { key: "err.dept", n };
  }
  const e = s.escalate;
  if (e !== null && (!Number.isInteger(e.days) || e.days < 1 ||
    e.days > 60)) return { key: "err.days", n };
  if (e !== null && e.to.id === "") return { key: "err.escTo", n };
  return null;
}

export function checkSteps(steps: readonly StepDef[]): Problem | null {
  if (steps.length === 0) return { key: "err.none", n: 0 };
  if (steps.length > 8) return { key: "err.many", n: 0 };
  for (const [i, s] of steps.entries()) {
    const p = stepProblem(s, i + 1);
    if (p !== null) return p;
  }
  return null;
}
