import { canAsk } from "../reports/ask/useAsk";
import { fold } from "./normalise";
import { bestRule, mayAsk, nearestRules } from "./match";
import type { Answer, Ctx } from "./answer-types";
import * as own from "./answers-own";
import * as team from "./answers-team";
import type { Rule } from "./rules";

/**
 * A question to an outcome, by the documented rules and nothing else:
 * an answer (with the rule that gave it), a refusal that names why the
 * role may not ask, or "no rule matched" with the nearest rules. Pure:
 * it reads the records in `Ctx` and returns data for the screen.
 */
export type Outcome =
  | { kind: "answer"; rule: Rule; score: number; answer: Answer }
  | { kind: "denied"; rule: Rule; pay: boolean; nearest: Rule[] }
  | { kind: "none"; nearest: Rule[]; finder: boolean };

/** The answer one rule gives; every rule has a branch (tested). */
export function answerFor(rule: Rule, c: Ctx, question: string): Answer {
  switch (rule.id) {
    case "own.leave-balance": return own.leaveBalance(c);
    case "own.payslip-months": return own.payslipMonths(c);
    case "own.payslip-net": return own.payslipNet(c);
    case "own.papers-expiring":
      return own.papersOf(c, [c.me], 90, "own", rule.id);
    case "own.requests-open": return own.requestsOpen(c);
    case "own.expense-claims": return own.expenseClaims(c);
    case "team.on-leave": return team.onLeave(c, "team", rule.id);
    case "team.waiting-for-me": return team.waitingForMe(c);
    case "team.papers-expiring": return team.teamPapers(c);
    case "company.on-leave": return team.onLeave(c, "company", rule.id);
    case "company.headcount": return team.headcount(c);
    case "company.papers-expiring": return team.companyPapers(c);
    case "company.net-pay": return team.netPay(c);
    case "finder.report": return team.reportFinder(c,
      team.finderQuery(question, fold(question)));
    default: throw new Error(`NO_ANSWER: rule "${rule.id}" has no answer`);
  }
}

export function respond(question: string, c: Ctx): Outcome {
  const hit = question.trim() === "" ? null : bestRule(question, c.role);
  if (hit === null) {
    return { kind: "none", nearest: nearestRules(question, c.role),
      finder: canAsk(c.role) };
  }
  if (!mayAsk(hit.rule, c.role)) {
    return { kind: "denied", rule: hit.rule, nearest:
      nearestRules(question, c.role),
    pay: hit.rule.pay === true && c.role === "it" };
  }
  return { kind: "answer", rule: hit.rule, score: hit.score,
    answer: answerFor(hit.rule, c, question) };
}
