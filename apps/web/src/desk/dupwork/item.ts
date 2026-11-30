import { hrefOf } from "../../demo/route";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { demoTracker } from "./demo-adapter";
import { bookedIds, mayOpen, picture } from "./model";
import { ownTasks } from "./own-adapter";
import { sayIn } from "./words";

/**
 * A pair of work items as an item page (`#/item/desk/dup-work.<pair>`).
 * It names the two teams and the shared words, no person and no amount.
 */
export function dupItem(c: Ctx, ref: string, v: Viewer): ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const ports = [demoTracker(dc.asOf), ownTasks(dc, c.time,
    bookedIds(c.s))];
  for (const port of ports) {
    const p = picture(dc, c.s, port).pairs.find((x) => x.ref === ref);
    if (p === undefined) continue;
    const say = sayIn("en");
    return { type: "desk", id: `dup-work.${ref}`, label: "Possible overlap",
      title: say("dup.pairTitle", { a: p.a.team, b: p.b.team }),
      what: say("dup.shared", { words: p.score.shared.join(", ") }) +
        " " + say("dup.score", { pct: p.score.pct,
          n: p.score.shared.length, u: p.score.union }),
      why: "Two teams may be doing the same work. It is a question for " +
        "them, not a finding.",
      since: { iso: p.a.created > p.b.created ? p.a.created : p.b.created,
        word: "Created" },
      state: p.state === "to-look-at" ? "open" : "done",
      stateWord: say(p.state === "to-look-at" ? "dup.look"
        : p.state === "talk" ? "dup.talkBooked" : "dup.notDup"),
      personId: null, involves: [], ownerKey: null, ownerId: null,
      how: p.state === "to-look-at" ? ["Read the two titles.",
        "Book a talk between the teams, or mark it not a duplicate."] : [],
      fix: { kind: "steps" }, fixTitle: "What to do",
      record: { href: hrefOf("desk", "dup-work"), label: "Open the radar" },
      pay: false, facts: [] };
  }
  return null;
}
