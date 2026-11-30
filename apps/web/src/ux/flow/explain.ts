import { money, text, count, type Explanation }
  from "../../components/explain";
import type { Fils } from "@payroll/engine";
import { DEFAULT_MIN_PERCENT, needAtWork } from "./coverage";
import type { Say } from "./words";

/**
 * The working behind "Short-staffed": the team size, the minimum at
 * work (a planning default, so its status is "convention") and how many
 * of the chosen days fall short. Counts only; no names.
 */
export function coverExplain(p: { team: number; shortDays: number;
  subject: string; say: Say }): Explanation {
  const { say } = p;
  const need = needAtWork(p.team);
  return { id: "uxflow:cover", title: say("pick.xTitle"),
    subject: p.subject,
    summary: say("pick.xSummary", { need, team: p.team,
      pct: DEFAULT_MIN_PERCENT }),
    result: { label: say("pick.xResult"),
      value: count(p.shortDays, String(p.shortDays)) },
    inputs: [
      { label: say("pick.xTeam"), value: count(p.team, String(p.team)),
        from: say("pick.xFrom") },
      { label: say("pick.xNeed"), value: count(need, String(need)),
        from: say("pick.xFrom") },
      { label: say("pick.xOffRule"),
        value: text(`${DEFAULT_MIN_PERCENT}%`), from: say("pick.xFrom") }],
    rules: [{ text: say("pick.xDefault"), status: "convention",
      statusLabel: null, citation: say("pick.xOffRule") }],
    steps: [{ text: say("pick.xSummary", { need, team: p.team,
      pct: DEFAULT_MIN_PERCENT }),
    value: count(p.shortDays, String(p.shortDays)) }],
    notComputed: [], scope: say("pick.xScope") };
}

/** The figure on a request being signed off, as recorded on it. */
export function signExplain(p: { id: string; title: string;
  subject: string; fils: Fils; say: Say }): Explanation {
  const { say } = p;
  return { id: `uxflow:sign:${p.id}`, title: say("sign.xTitle"),
    subject: p.subject, summary: say("sign.xSummary"),
    result: { label: say("sign.xResult"), value: money(p.fils) },
    inputs: [{ label: say("sign.xResult"), value: money(p.fils),
      from: say("sign.xFrom") }],
    rules: [],
    steps: [{ text: p.title, value: money(p.fils) }],
    notComputed: [], scope: say("sign.xScope") };
}
