import { hrefOf } from "../../demo/route";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { demoRevenue } from "./demo-adapter";
import { mayOpen, periodOf, picture } from "./model";
import { sayIn } from "./words";

/**
 * A payback estimate as an item page (`#/item/desk/hiroi.<request>`).
 * It names the role and the department, never an amount or a person;
 * the page holds the figures and the arithmetic.
 */
export function hiroiItem(c: Ctx, id: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const port = demoRevenue(c.s.sales, dc.asOf);
  const p = picture(dc, c.s, port.read({ ...periodOf(dc.asOf),
    departmentIds: [] }));
  const h = p.hires.find((x) => x.id === id);
  if (h === undefined) return null;
  const say = sayIn("en");
  return { type: "desk", id: `hiroi.${id}`, label: say("item.label"),
    title: say("item.title", { title: h.title }),
    what: say("item.what", { dept: h.deptName }), why: say("item.why"),
    since: null, state: h.tenths === null ? "open" : "done",
    stateWord: h.tenths === null ? "Not computed" : "Estimate",
    personId: null, involves: [], ownerKey: null, ownerId: null,
    how: h.tenths === null ? [say(`hire.${h.why ?? "no-revenue"}`)] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "hiroi"), label: say("item.open") },
    pay: true, facts: [] };
}
