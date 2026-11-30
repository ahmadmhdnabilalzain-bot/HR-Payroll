import type { DeskSettings, Ticket, World } from "./model";
import { scope, satisfaction, type Satisfaction } from "./report-data";
import { clocksOf } from "./sla";
import { isOpen, policyOf } from "./world";

/**
 * The overview's figures, each with the ticket ids behind it. The seat's
 * view (`sees`) decides which tickets exist for it: the IT manager's
 * numbers cover staff tickets only. Pure.
 */
export interface QueueLine { queueId: string; open: string[];
  late: string[]; oldest: number | null }

export interface Figures {
  open: string[]; unassigned: string[]; mine: string[]; warning: string[];
  late: string[]; waiting: string[]; resolved: string[];
  sat: Satisfaction; queues: QueueLine[];
}

export function figures(w: World, set: DeskSettings, now: number,
  me: string, sees: (t: Ticket) => boolean): Figures {
  const all = scope(w, { queue: "", kind: "all", sees });
  const open = all.filter(isOpen);
  const badge = (t: Ticket) => clocksOf(t, policyOf(w, t), set, now).badge;
  const id = (ts: Ticket[]): string[] => ts.map((t) => t.id);
  const queues = w.queues.filter((q) => all.some((t) =>
    t.queueId === q.id) || sees({ kind: q.kind } as Ticket))
    .map((q) => {
      const ts = open.filter((t) => t.queueId === q.id);
      return { queueId: q.id, open: id(ts),
        late: id(ts.filter((t) => badge(t) === "breached")),
        oldest: ts.length === 0 ? null
          : now - Math.min(...ts.map((t) => t.createdAt)) };
    });
  return {
    open: id(open), unassigned: id(open.filter((t) =>
      t.assignee === null)),
    mine: id(open.filter((t) => t.assignee === me)),
    warning: id(open.filter((t) => badge(t) === "warning")),
    late: id(open.filter((t) => badge(t) === "breached")),
    waiting: id(all.filter((t) => t.status === "pending")),
    resolved: id(all.filter((t) => t.status === "resolved")),
    sat: satisfaction(w, { queue: "", kind: "all", sees }), queues };
}
