import { count, text, type Explanation } from "../components/explain";
import type { Ticket } from "./model";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import { span } from "./bits";

/**
 * The explain drawer's working for a ticket's service clock: the policy,
 * the target for this priority, what is used, any pause, and the due
 * time, which is exactly what the screens show.
 */
export function slaExplain(desk: Desk, t: Ticket,
  kind: "first" | "resolve"): Explanation {
  const { say } = desk;
  const pol = desk.policy(t);
  const c = desk.clocks(t)[kind];
  const cal = say(pol.calendar === "always" ? "core.ex.calAlways"
    : "core.ex.calBusiness");
  const name = say(kind === "first" ? "core.sla.first"
    : "core.sla.resolve");
  return {
    id: `hd-sla-${t.id}-${kind}`, title: say("core.ex.title"),
    subject: `${t.ref} · ${name}`, summary: say("core.ex.summary"),
    result: { label: name, value: text(say(`core.sla.${c.state}` as
      WordKey)) },
    inputs: [
      { label: say("core.ex.target", { priority: say(
        `core.pr.${t.priority}` as WordKey) }),
      value: count(c.target, span(desk, c.target)),
      from: say("core.ex.from") },
      { label: say("core.ex.used"), value: count(c.used, span(desk, c.used)),
        from: say("core.ex.from") },
    ],
    rules: [1, 2, 3, 4].map((n) => ({
      text: say(`core.ex.rule${String(n)}` as WordKey,
        { pct: desk.settings.warnPct }),
      status: "convention" as const, statusLabel: null,
      citation: say("core.ex.from") })),
    steps: [{ text: say("core.ex.policy", { name: pol.name[desk.lang],
      cal }) },
    { text: c.dueAt === null ? say("core.ex.paused")
      : `${say("core.ex.due")}: ${desk.at(c.dueAt)}` }],
    notComputed: [say("core.ex.left")], scope: say("core.ex.scope"),
  };
}
