import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { hrefOf } from "../../demo/route";
import { personFor } from "../../demo/time-off";
import type { Tile } from "../../home/board/tiles";
import { membersOf } from "../people";
import { pollPhase } from "../polls/model";
import { availableOf } from "../points/model";
import type { Poll } from "../polls/types";

/**
 * Home tiles of the two extras. Each is its own count, never part of
 * "Waiting for a decision", and each is left out while its switch is off
 * (the module's `when`). Neither carries a figure of money.
 */

/** Whether a person is asked by a poll (its audience, still at work). */
export function askedBy(d: DemoData, p: Poll, me: string): boolean {
  if (p.audience.kind === "list") return p.audience.ids.includes(me);
  return membersOf(d, p.audience.kind === "company"
    ? { kind: "company" }
    : { kind: "department", departmentId: p.audience.departmentId })
    .some((x) => x.id === me);
}

export function pollsTile(d: DemoData, s: DemoState): Tile {
  const me = personFor(d, s.role);
  const today = d.people.asOf;
  const open = Object.values(s.xpolls.defs).filter((p) =>
    pollPhase(p, today) === "open" && askedBy(d, p, me) &&
    !(s.xpolls.voted[p.id] ?? []).includes(me));
  return { id: "polls" as Tile["id"], title: "Polls",
    count: open.length, unit: "polls waiting for your vote",
    status: "ok", worst: open.length === 0 ? "No poll is waiting"
      : `${open[0]?.question ?? ""}`,
    facts: [], href: hrefOf("engage", "polls"), link: "Open polls",
    due: null };
}

export function pointsTile(d: DemoData, s: DemoState): Tile {
  const me = personFor(d, s.role);
  const left = availableOf(s.xpoints, me);
  return { id: "points" as Tile["id"], title: "Recognition points",
    count: left, unit: "points you can request", status: "ok",
    worst: "Points follow praise; redemption is signed off by HR",
    facts: [], href: hrefOf("engage", "points"), link: "Open points",
    due: null };
}
