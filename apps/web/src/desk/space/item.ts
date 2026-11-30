import { hrefOf } from "../../demo/route";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { mayOpen, picture } from "./model";

/**
 * The desk-sharing proposal as an item page
 * (`#/item/desk/space.proposal`). It names no person and no amount
 * (a saving in money is on the page, behind Hide amounts).
 */
export function spaceItem(c: Ctx, id: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v) || id !== "proposal") return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const co = picture(dc).company;
  const booked = picture(dc).booked !== null;
  return { type: "desk", id: "space.proposal", label: "Desk-sharing proposal",
    title: "Desk-sharing proposal",
    what: `Keep ${String(co.proposed)} of ${String(co.desks)} desks, ` +
      `which frees ${String(co.saving)}, from declared office days.`,
    why: "The peak number of people declared in the office, plus the " +
      "spare share your company set, needs fewer desks than there are. " +
      "It is a proposal; nothing is applied.",
    since: { iso: dc.asOf, word: "Read" },
    state: booked || co.saving <= 0 ? "done" : "open",
    stateWord: booked ? "Booked as a task" : co.saving <= 0
      ? "Nothing to propose" : "To review",
    personId: null, involves: [], ownerKey: null, ownerId: null,
    how: booked ? [] : ["Check the arithmetic under Why this figure.",
      "Book it as a task for HR or the General manager."],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "space"), label: "Open the page" },
    pay: false, facts: [] };
}
