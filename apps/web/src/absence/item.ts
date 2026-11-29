import { hrefOf } from "../demo/route";
import type { Ctx, ItemModel, Resolver } from "../item/types";
import { nameOf } from "../item/util";
import { parseItemId, unexplainedToday } from "./detect";
import { noShowKey } from "./state";

/**
 * The item page of an unexplained absence (`#/item/absence/<person>:
 * <date>`): HR's, until a record settles it. The fix panel holds the
 * actions (message, call, record as sick leave, other leave,
 * unauthorised absence, keep open). Only today's can open; one that is
 * settled says so. No amount is ever written here.
 */
export const absenceItem: Resolver = (c: Ctx, id: string):
  ItemModel | null => {
  const a = parseItemId(id);
  if (a === null) return null;
  const { d, s } = c;
  if (d.people.person(a.employeeId) === null) return null;
  const hr = d.people.personas().hrId;
  const open = unexplainedToday(d, s).some((u) =>
    u.employeeId === a.employeeId && u.date === a.date);
  const mark = s.absenceMarks[noShowKey(a.employeeId, a.date)];
  const settled = mark?.status === "settled";
  if (!open && !settled && a.date !== d.people.asOf) return null;
  const name = nameOf(d, a.employeeId);
  return { type: "absence", id, label: "Unexplained absence",
    title: `Unexplained absence: ${name}`,
    what: `${name} was due to work, has not logged attendance, has no leave ` +
      "booked and has told nobody.",
    why: "The day is either leave, sick leave or an unpaid absence. " +
      "Pay for the day depends on which, and the pay run shows it " +
      "before release.",
    since: { iso: a.date, word: "Today" },
    state: settled ? "done" : "open",
    stateWord: settled ? "Recorded" : mark?.status === "kept-open"
      ? "Kept open" : "Open",
    personId: a.employeeId, involves: [], ownerKey: null, ownerId: hr,
    how: ["Message the person in the app, or call them.",
      "Ask what happened. If they are in hospital, record sick leave: " +
      "it waits for the medical report.",
      "If nobody can say, keep it open and look again, or record an " +
      "unauthorised absence with a reason."],
    fix: { kind: "absence", employeeId: a.employeeId, date: a.date },
    fixTitle: "What happened?", pay: true,
    record: { href: hrefOf("time-off", "attendance"),
      label: "Open attendance today" },
    facts: [{ label: "Day", value: "No attendance logged, no leave",
      iso: a.date }] };
};
