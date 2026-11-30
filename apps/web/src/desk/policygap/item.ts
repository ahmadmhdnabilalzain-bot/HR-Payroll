import { hrefOf } from "../../demo/route";
import { personFor } from "../../demo/time-off";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { mayOpen, picture } from "./model";
import { linesOf } from "./parts";
import { sayIn } from "./words";

/**
 * A policy comparison as an item page (`#/item/desk/policy-gap.<id>`).
 * HR and the General manager only. Its words name the policy and the
 * count, never a person: the records are reached through the link.
 */
export function gapItem(c: Ctx, id: string, v: Viewer): ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const g = picture(dc, c.s).gaps.find((x) => x.id === id);
  if (g === undefined) return null;
  const say = sayIn("en");
  const l = linesOf(say, g);
  const open = g.review === "to-review";
  return { type: "desk", id: `policy-gap.${id}`, label: "Policy difference",
    title: `Policy against practice: ${l.name}`,
    what: `${l.policy}. ${g.n === 0 ? say("row.none") : l.practice}.`,
    why: "A written policy line and the records can drift apart. It is " +
      "a prompt to look, not a finding about anyone.",
    since: { iso: dc.asOf, word: "Read" },
    state: open ? "open" : "done",
    stateWord: open ? "To review" : g.review === "reviewed" ? "Reviewed"
      : g.review === "task" ? "Task booked" : "No difference",
    personId: null, involves: [], ownerKey: null,
    ownerId: personFor(c.d, "hr"),
    how: open ? ["Open the records and look at each difference.",
      "Mark it reviewed, or book a task to change the policy or the " +
        "practice."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "policy-gap", id),
      label: "Open the comparison" },
    pay: false, facts: [] };
}
