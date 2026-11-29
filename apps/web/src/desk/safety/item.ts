import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, isOffice, type Viewer } from "../ctx";
import { countWords, progressOf, trainingById } from "./model";

/**
 * A short training as an item page (`#/item/desk/safety.<training>`):
 * the company's text in plain steps, and whether the viewer has read it.
 * HR and the General manager also see the count; a manager sees their
 * team's count only when the team is five or more.
 */
export function safetyItem(c: Ctx, id: string, v: Viewer)
  : ItemModel | null {
  if (v.readOnly || trainingById(id) === undefined) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const p = progressOf(dc, c.s).find((x) => x.training.id === id);
  if (p === undefined) return null;
  const counts = isOffice(v) || v.role === "manager";
  return { type: "desk", id: `safety.${id}`, label: "Short training",
    title: p.training.title,
    what: `${String(p.training.minutes)} minutes to read. ` +
      (p.mine === null ? "You have not confirmed it yet."
        : `You confirmed it on ${formatDate(p.mine.on, "en")}.`) +
      (counts ? ` Confirmed by ${countWords(p.confirmed, p.total,
        p.masked)}.` : ""),
    why: "The company's own short text, read in a minute or two. A " +
      "confirmation records that you read it; it is not a test or a " +
      "certificate.",
    since: null, state: p.mine === null ? "open" : "done",
    stateWord: p.mine === null ? "Not yet read" : "Read and confirmed",
    personId: null, involves: [v.me], ownerKey: null, ownerId: null,
    how: [...p.training.points], fix: { kind: "steps" },
    fixTitle: "The text",
    record: { href: hrefOf("desk", "safety"), label: "Open the list" },
    pay: false, facts: [] };
}
