import { hrefOf } from "../../demo/route";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { demoBuilding } from "./demo-adapter";
import { mayOpen, picture, tenths } from "./model";
import { sayIn } from "./words";

/**
 * A zone as an item page (`#/item/desk/building.<zone>`). Counts and
 * kWh only; it names a place, never a person.
 */
export function zoneItem(c: Ctx, ref: string, v: Viewer): ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const r = picture(dc, c.s, demoBuilding(dc.asOf)).rows
    .find((x) => x.zone.id === ref);
  if (r === undefined) return null;
  const say = sayIn("en");
  const days = r.under.map((wd) => say(`bld.wd.${String(wd)}`)).join(", ");
  const open = r.state === "to-look-at";
  return { type: "desk", id: `building.${ref}`, label: "Building zone",
    title: `Zone ${r.zone.label}`,
    what: `Over ${String(r.days)} days: average occupancy ` +
      `${tenths(r.avgTenths)}, peak ${String(r.peak)}, ` +
      `${String(r.kwh)} kWh.` + (r.under.length === 0 ? ""
      : ` Used under the setting on ${days}.`),
    why: "A quiet zone still uses energy. Closing it on its quiet days " +
      "is a question about space, not a finding.",
    since: { iso: dc.asOf, word: "Read" },
    state: open ? "open" : "done",
    stateWord: say(open ? "bld.look" : r.state === "booked"
      ? "bld.booked" : r.state === "left" ? "bld.left" : "bld.stateNone"),
    personId: null, involves: [], ownerKey: null, ownerId: null,
    how: open ? ["Look at the quiet weekdays.",
      "Book a review as a task, or leave it as it is."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "building"), label: "Open the page" },
    pay: false, facts: [] };
}
