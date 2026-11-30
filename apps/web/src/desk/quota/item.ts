import { hrefOf } from "../../demo/route";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { mayOpen, picture } from "./model";
import { sayIn } from "./words";

/**
 * The quota proposal for a period as an item page
 * (`#/item/desk/quota.<period>`). It names the period and the number of
 * people, never an amount or a name; the page holds the figures.
 */
export function quotaItem(c: Ctx, id: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const p = picture(dc, c.s);
  if (id !== p.period.key || p.status !== "proposal") return null;
  const say = sayIn("en");
  return { type: "desk", id: `quota.${id}`, label: say("item.label"),
    title: say("item.title", { period: id }),
    what: say("item.what", { period: id, n: p.rows.length }),
    why: say("item.why"),
    since: { iso: p.period.from, word: "Period starts" },
    state: p.reviewed === "current" ? "done" : "open",
    stateWord: p.reviewed === "current" ? "Reviewed" : "Proposal",
    personId: null, involves: [], ownerKey: null, ownerId: null,
    how: p.reviewed === "current" ? [] : ["Read the basis on the page.",
      "Mark it reviewed, or book a task for the sales head."],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "quota"), label: say("item.open") },
    pay: true, facts: [] };
}
