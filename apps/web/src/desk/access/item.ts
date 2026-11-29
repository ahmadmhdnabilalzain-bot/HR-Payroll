import { hrefOf } from "../../demo/route";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { leaversOf, mayOpen } from "./model";

/**
 * A leaver's access review as an item page
 * (`#/item/desk/access.<person>`). HR and the General manager open it;
 * the IT manager works from the list (the item page's own rule keeps IT
 * to work they were given).
 */
export function accessItem(c: Ctx, id: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v) || v.role === "it") return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const l = leaversOf(dc, c.s).find((x) => x.employeeId === id);
  if (l === undefined) return null;
  const day = (iso: string): string => formatDate(iso, "en");
  const open = l.systems.filter((x) => x.state === "open");
  return { type: "desk", id: `access.${id}`, label: "Access review",
    title: `Access review: ${l.name}`,
    what: `${l.stage === "leaving" ? "Last working day" : "Left on"} ` +
      `${day(l.lastDay)}. ${String(open.length)} of ` +
      `${String(l.systems.length)} company systems still open` +
      `${l.equipment.length > 0 ? `, ${String(l.equipment.length)} ` +
        "items of equipment still held" : ""}.`,
    why: "A person who has left should lose the company's systems the " +
      "day they go, so the company's files stay with the company.",
    since: { iso: l.lastDay, word: l.stage === "leaving"
      ? "Last day" : "Left" },
    state: open.length === 0 ? "done" : "open",
    stateWord: open.length === 0 ? "All closed" : l.late
      ? "Late: access still open" : "Access open",
    personId: id, involves: [], ownerKey: null,
    ownerId: personFor(c.d, "it"),
    how: open.map((x) => `${x.system.name} (${x.system.owner}).`),
    fix: { kind: "steps" }, fixTitle: "Still to close",
    record: { href: hrefOf("desk", "access", id),
      label: "Open the access review" },
    pay: false, facts: l.systems.filter((x) => x.closedOn !== null)
      .map((x) => ({ label: x.system.name, value: "Closed",
        iso: x.closedOn! })) };
}
