import { count, text, type ExplainValue, type Explanation }
  from "../components/explain";
import { ticketOf } from "./world";
import type { Desk } from "./useDesk";

/** What an explain drawer needs besides the desk. */
export interface Why {
  id: string;
  /** The figure's name, and whose it is (a queue, a person). */
  title: string;
  subject: string;
  result: ExplainValue;
  /** The tickets behind the figure. */
  ids: string[];
  rules: string[];
  /** One line of working, after the tickets (optional). */
  working?: string;
}

/**
 * The working for a count or a share: the tickets that were counted, one
 * line each, and the rule. `undefined` when no ticket is behind the
 * figure (it then shows as a plain number).
 */
export function why(desk: Desk, o: Why): Explanation | undefined {
  if (o.ids.length === 0) return undefined;
  const { say } = desk;
  const line = (id: string): string => {
    const t = ticketOf(desk.w, id);
    return t === undefined ? id : `${t.ref} · ${t.subject}`;
  };
  return {
    id: `hd-${o.id}`, title: o.title, subject: o.subject,
    summary: say("rep.ex.summary", { n: o.ids.length }),
    result: { label: o.title, value: o.result },
    inputs: [{ label: say("rep.ex.counted"),
      value: count(o.ids.length, say("rep.ex.tickets",
        { n: o.ids.length })), from: say("rep.ex.from") }],
    rules: o.rules.map((r) => ({ text: r, status: "convention" as const,
      statusLabel: null, citation: null })),
    steps: [...o.ids.map((id) => ({ text: line(id) })),
      ...(o.working === undefined ? [] : [{ text: o.working }])],
    notComputed: [say("rep.ex.left")], scope: say("rep.ex.scope"),
  };
}

export const numberValue = (n: number, label: string): ExplainValue =>
  count(n, label);
export const textValue = (s: string): ExplainValue => text(s);
