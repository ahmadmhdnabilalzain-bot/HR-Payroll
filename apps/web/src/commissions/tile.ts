import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import type { Tile } from "../home/board/tiles";
import { AGENT_MONTH, AGENT_MONTH_TEXT, statements } from "./source";
import { agentStatus } from "./state";
import { STATUS_WORD } from "./Month";

/**
 * The Home tile of the commission module: the month's batch and what it
 * waits for. Its own count; never part of "Waiting for a decision"
 * (approvals only). Built for the HR and General manager boards, and
 * only while the module is on for the tenant.
 */
export function commissionTile(_d: unknown, s: DemoState): Tile {
  const status = agentStatus(s.agentMonths[AGENT_MONTH]);
  const mine = s.role === "gm" ? status === "waiting"
    : status === "open" || status === "declined" || status === "signed";
  const left = status === "booked" ? 0 : statements().length;
  return { id: "commissions", title: "Agent and broker commission",
    count: left, unit: "statements",
    status: mine ? "action" : status === "booked" ? "ok" : "watch",
    worst: `${AGENT_MONTH_TEXT}: ${STATUS_WORD[status].toLowerCase()}`,
    facts: [], href: hrefOf("commissions", "statements"),
    link: "Open the statements", due: null };
}
