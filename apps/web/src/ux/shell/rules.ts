import type { Role } from "../../demo/state";
import { isTunnelPage } from "./focus";

/**
 * The context pill's rules: plain lookups on the page and the seat's
 * role. No model, no learning, no prediction: the same page and role
 * always give the same suggestions, and each one names its rule.
 */
export interface Where {
  section: string;
  rest: readonly string[];
}

export interface Suggestion {
  /** Words key of the label, e.g. "act.runs". */
  label: string;
  route: { section: string; rest: string[] };
}

export interface Rule {
  id: string;
  /** Words key of the page's name. */
  page: string;
  when(w: Where, role: Role): boolean;
  actions: readonly Suggestion[];
}

const go = (label: string, section: string, ...rest: string[]):
  Suggestion => ({ label, route: { section, rest } });

const COMPANY: readonly Role[] = ["hr", "gm"];
const company = (r: Role): boolean => COMPANY.includes(r);

const AUDIT = go("act.audit", "reports", "audit");
const TASKS = go("act.tasks", "home", "tasks");
const HOME = go("act.home", "home");

/** In order: the first rule that fits is the one used. */
export const RULES: readonly Rule[] = [
  { id: "it", page: "page.other", when: (_w, r) => r === "it",
    actions: [go("act.setup", "setup"), AUDIT, TASKS] },
  { id: "settlements", page: "page.settlements",
    when: (w, r) => company(r) && (w.section === "settle-difc" ||
      w.section === "pay-run" && w.rest[0] === "settlements"),
    actions: [go("act.run", "pay-run"), go("act.loans", "loanask"),
      AUDIT] },
  { id: "pay-run", page: "page.pay-run",
    when: (w, r) => company(r) && isTunnelPage(w),
    actions: [go("act.runs", "pay-run", "runs"),
      go("act.settlements", "pay-run", "settlements"), AUDIT] },
  { id: "home-company", page: "page.home",
    when: (w, r) => company(r) && w.section === "home",
    actions: [go("act.run", "pay-run"), TASKS,
      go("act.people", "people")] },
  { id: "home-staff", page: "page.home",
    when: (w) => w.section === "home",
    actions: [TASKS, go("act.timeOff", "time-off"), go("act.me", "me")] },
  { id: "people", page: "page.people",
    when: (w, r) => company(r) && w.section === "people",
    actions: [go("act.timeOff", "time-off"), go("act.run", "pay-run"),
      AUDIT] },
  { id: "time-off", page: "page.time-off",
    when: (w) => w.section === "time-off", actions: [TASKS, HOME] },
  { id: "any", page: "page.other", when: () => true,
    actions: [HOME, TASKS] },
];

export interface Picked {
  rule: Rule;
  /** At most three, never the page itself, only what the seat may open. */
  actions: Suggestion[];
}

const MAX = 3;

/** The rule for a page and role, with its suggestions that pass `may`. */
export function pick(w: Where, role: Role,
  may: (route: Suggestion["route"]) => boolean): Picked {
  const rule = RULES.find((r) => r.when(w, role)) ?? RULES[RULES.length - 1]!;
  const here = (s: Suggestion): boolean => s.route.section === w.section &&
    s.route.rest.join("/") === w.rest.join("/");
  const actions = rule.actions.filter((s) => !here(s) && may(s.route))
    .slice(0, MAX);
  return { rule, actions };
}
