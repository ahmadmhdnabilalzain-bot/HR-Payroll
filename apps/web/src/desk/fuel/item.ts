import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { mayOpen, picture, REASON_WORD } from "./model";

/**
 * A fuel fill as an item page (`#/item/desk/fuel.<fill>`). Its words
 * name the car and the day, never an amount (the page shows the amount
 * through the masked figure). HR and the General manager only; a pay
 * item, so the IT manager never sees it.
 */
export function fuelItem(c: Ctx, id: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const x = picture(dc, c.s).fills.find((f) => f.fill.id === id);
  if (x === undefined) return null;
  const driver = x.driverId === null ? "no driver on record"
    : dc.name(x.driverId);
  return { type: "desk", id: `fuel.${id}`, label: "Fuel fill",
    title: `Fuel fill: ${x.carName}`,
    what: `A fuel-card fill on ${formatDate(x.fill.on, "en")}; the car ` +
      `was held by ${driver}.` + (x.reasons.length === 0 ? ""
      : ` To look at: ${x.reasons.map((r) => REASON_WORD[r])
        .join("; ")}.`),
    why: "Fuel is paid by the company, so a fill that does not fit the " +
      "car's day is worth a question. It is a question, not a finding.",
    since: { iso: x.fill.on, word: "Filled" },
    state: x.state === "to-look-at" ? "open" : "done",
    stateWord: x.state === "to-look-at" ? "To look at"
      : x.state === "fine" ? "Marked fine" : x.state === "asked"
        ? "Driver asked" : "Nothing to look at",
    personId: x.driverId, involves: [], ownerKey: null, ownerId: null,
    how: x.state === "to-look-at" ? ["Check the day against the car's " +
      "record.", "Mark it fine, or ask the driver, as a task."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "fuel", id), label: "Open the fill" },
    pay: true, facts: [] };
}
