import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { demoCalendar } from "./demo-adapter";
import { mayOpen, picture } from "./model";

/**
 * A meeting that cuts across focus time as an item page
 * (`#/item/desk/focus.<occurrence>`). It names the day, the time and
 * the organiser, never a title (the calendar port carries none), and
 * no cost: it shows no pay.
 */
export function focusItem(c: Ctx, id: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const port = demoCalendar(c.s.meetings.items, dc.asOf);
  const x = picture(dc, port).proposals.find((p) => p.event.ref === id);
  if (x === undefined) return null;
  const e = x.event;
  return { type: "desk", id: `focus.${id}`, label: "Meeting and focus time",
    title: `Meeting on ${formatDate(e.date, "en")} at ${e.start}`,
    what: `A meeting from ${e.start} to ${e.end}, organised by ` +
      `${dc.name(e.organiserId)}. ${String(x.cuts.length)} attendees ` +
      `have focus time set aside then (${String(x.minutes)} minutes).`,
    why: "Focus time is set by each person for themselves. This is a " +
      "suggestion to the organiser to consider moving the meeting, " +
      "not a decline.",
    since: { iso: e.date, word: "Meeting" },
    state: x.state === "open" ? "open" : "done",
    stateWord: x.state === "open" ? "To look at" : x.state === "asked"
      ? "Organiser asked" : "Left as it is",
    personId: null, involves: [e.organiserId], ownerKey: null,
    ownerId: null,
    how: x.state === "open" ? ["Ask the organiser to consider moving " +
      "it, as a task.", "Or leave it as it is."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "focus", id), label: "Open the page" },
    pay: false, facts: [] };
}
