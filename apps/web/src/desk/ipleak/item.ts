import { hrefOf } from "../../demo/route";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { isOpen, leaversOf, mayOpen } from "./model";
import { sayIn } from "./words";

/**
 * A leaver's checklist as an item page (`#/item/desk/ip-leak.<person>`).
 * HR and the General manager only (the IT manager works from the list:
 * the contract and the handover are not theirs). No pay.
 */
export function leakItem(c: Ctx, id: string, v: Viewer): ItemModel | null {
  if (!mayOpen(v) || v.role === "it") return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const l = leaversOf(dc, c.s).find((x) => x.employeeId === id);
  if (l === undefined) return null;
  const say = sayIn("en");
  const day = (iso: string): string => formatDate(iso, "en");
  const open = l.steps.filter(isOpen);
  return { type: "desk", id: `ip-leak.${id}`, label: "Leaver checklist",
    title: `Leaver checklist: ${l.name}`,
    what: `${l.stage === "leaving" ? "Last working day" : "Left on"} ` +
      `${day(l.lastDay)}. ${String(open.length)} of ` +
      `${String(l.steps.length)} steps open` +
      `${l.late > 0 ? `, ${String(l.late)} past due` : ""}.`,
    why: "Company information stays with the company when a person " +
      "leaves. These are steps on the company's own systems; nothing " +
      "reads a personal account.",
    since: { iso: l.lastDay, word: l.stage === "leaving" ? "Last day"
      : "Left" },
    state: open.length === 0 ? "done" : "open",
    stateWord: open.length === 0 ? "All done" : l.late > 0
      ? "Past due" : "Steps open",
    personId: id, involves: [], ownerKey: null,
    ownerId: personFor(c.d, "hr"),
    how: open.slice(0, 8).map((y) => y.system === null
      ? say(`step.${y.kind}`)
      : say(`step.${y.kind}`, { system: say(`sys.${y.system.id}`) })),
    fix: { kind: "steps" }, fixTitle: "Still to do",
    record: { href: hrefOf("desk", "ip-leak", id),
      label: "Open the checklist" },
    pay: false, facts: l.steps.filter((y) => y.done !== null)
      .map((y) => ({ label: y.system === null ? say(`step.${y.kind}`)
        : say(`step.${y.kind}`, { system: say(`sys.${y.system.id}`) }),
      value: "Done", iso: y.done!.on })) };
}
