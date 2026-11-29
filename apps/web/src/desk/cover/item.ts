import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { absencesOf, visibleAbsences } from "./model";

/**
 * An absence and its cover as an item page
 * (`#/item/desk/cover.<person>_<first day>`). The seat rule is applied
 * here, so a seat that may not see it reads "missing".
 */
export function coverItem(c: Ctx, key: string, _v: Viewer)
  : ItemModel | null {
  const dc = ctxOf(c.d, c.s, c.time);
  const a = visibleAbsences(dc, absencesOf(dc, c.s))
    .find((x) => x.key === key);
  if (a === undefined) return null;
  const day = (iso: string): string => formatDate(iso, "en");
  const left = a.tasks.filter((t) => t.bookedTaskId === null &&
    !t.waived);
  return { type: "desk", id: `cover.${key}`, label: "Cover while away",
    title: `Cover while away: ${dc.name(a.employeeId)}`,
    what: `Away ${day(a.from)} to ${day(a.to)}. ${String(a.tasks.length)}` +
      ` open ${a.tasks.length === 1 ? "task" : "tasks"}, ` +
      `${String(a.tasks.length - left.length)} covered or not needed.`,
    why: "Work that is due while someone is away needs a named person, " +
      "or it waits until they are back.",
    since: { iso: a.from, word: "Away from" },
    state: left.length === 0 ? "done" : "open",
    stateWord: left.length === 0 ? "Nothing left to cover"
      : a.state === "waiting" ? "Leave not yet decided"
        : "Cover to book",
    personId: a.employeeId,
    involves: [a.employeeId],
    ownerKey: null, ownerId: dc.person(a.employeeId)?.approverId ?? null,
    how: left.slice(0, 4).map((t) => `${t.task.title}: ${t.backupId ===
      null ? "no one is free" : `proposed ${dc.name(t.backupId)}`}.`),
    fix: { kind: "steps" }, fixTitle: "What is left",
    record: { href: hrefOf("desk", "cover", a.key),
      label: "Open the cover list" },
    pay: false, facts: [] };
}
