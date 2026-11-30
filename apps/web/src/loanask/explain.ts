import { fils } from "@payroll/engine";
import { money, text, type Explanation } from "../components/explain";
import type { LoanPolicy } from "./model";
import type { Say } from "./words";

/**
 * The working behind a person's loan limit: the accrued gratuity (the
 * engine's figure on the day), the company's share and fixed most, and
 * the limit. The rule is the company's own policy, so its status is
 * "convention" with the policy as its citation, never a law.
 */
export function limitExplain(p: { policy: LoanPolicy;
  accrued: number | null; limit: number | null; basis: string;
  date: string; name: string; say: Say }): Explanation {
  const { say, policy } = p;
  const amt = (n: number): ReturnType<typeof money> =>
    money(fils(BigInt(n)));
  return { id: "loanask:limit", title: say("x.title"), subject: p.name,
    summary: say("x.summary", { date: p.date,
      basis: say(`lim.${p.basis}`) }),
    result: { label: say("x.limit"), value: p.limit === null
      ? text(say("lim.not-computed")) : amt(p.limit) },
    inputs: [
      { label: say("x.accrued"), value: p.accrued === null
        ? text(say("page.notAccrued")) : amt(p.accrued),
      from: say("x.from") },
      { label: say("x.pct"), value: text(policy.pctOfGratuity === 0
        ? say("x.off") : `${policy.pctOfGratuity}%`),
      from: say("x.policy") },
      { label: say("x.cap"), value: policy.maxAmount === 0
        ? text(say("x.off")) : amt(policy.maxAmount),
      from: say("x.policy") }],
    rules: [{ text: say("x.ruleText"), status: "convention",
      statusLabel: say("x.policy"), citation: say("form.policy") }],
    steps: [{ text: say(`lim.${p.basis}`), value: p.limit === null
      ? text(say("lim.not-computed")) : amt(p.limit) }],
    notComputed: p.limit === null ? [say("lim.not-computed")] : [],
    scope: say("x.scope") };
}
