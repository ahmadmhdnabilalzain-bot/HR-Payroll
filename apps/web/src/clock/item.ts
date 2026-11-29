import { hrefOf } from "../demo/route";
import { hhmmOf } from "../demo/clock-state";
import type { Ctx, ItemModel, Resolver } from "../item/types";
import { nameOf } from "../item/util";
import { dayView, parseAlert, todayOf, type AlertKind } from "./model";

/**
 * The item page for a clock alert (`#/item/clock-alert/<kind>:<id>:
 * <date>`): late and missing clock-ins are the line manager's, an
 * away or no-photo clock event is HR's. Only today's alerts exist; an
 * alert that no longer holds says what changed. No place, distance or
 * picture is ever written on it.
 */

const TITLE: Record<AlertKind, string> = { late: "Late clock-in",
  missing: "No check-in yet", away: "Clocked away from a site",
  gap: "Checked in without a photo or place" };

const HOW: Record<AlertKind, string[]> = {
  late: ["Ask whether something happened on the way.",
    "If the time is wrong, the person can ask for a correction.",
    "Otherwise note it and carry on."],
  missing: ["Check whether the person is on leave or off sick.",
    "Ask them to check in, or to ask for a correction.",
    "If it stays open, tell HR."],
  away: ["Read the reason the person gave from the list.",
    "Ask the person if it does not fit their day.",
    "Note the answer."],
  gap: ["Read why the photo or place is missing.",
    "Ask the person if the reason is unclear.",
    "Clock-in never depends on the photo; the day stands."],
};

export const clockAlert: Resolver = (c: Ctx, id: string):
  ItemModel | null => {
  const a = parseAlert(id);
  if (a === null) return null;
  const { d, s } = c;
  if (a.date !== todayOf(d)) return null;
  const v = dayView(d, s, a.employeeId, a.date, true);
  const line = d.people.approverOf(a.employeeId);
  const hr = d.people.personas().hrId;
  const forHr = a.kind === "away" || a.kind === "gap";
  const owner = forHr ? hr : line;
  const name = nameOf(d, a.employeeId);
  const clocked = v.inMinute === null ? null : hhmmOf(v.inMinute);
  const done = a.kind === "missing" ? clocked !== null
    : a.kind === "late" ? v.flags.lateMinutes === 0 : false;
  return { type: "clock-alert", id, label: "Clock-in",
    title: `${TITLE[a.kind]}: ${name}`,
    what: a.kind === "late" ? `${name} checked in at ${clocked ?? ""}, ` +
      `${v.flags.lateMinutes} minutes after the shift start.`
      : a.kind === "missing" ? `${name} has not checked in and has no ` +
        "leave booked." : a.kind === "away"
        ? `${name} checked in or out away from a site and gave a reason.`
        : `${name} checked in without a photo or place, and gave a ` +
          "reason.",
    why: "The board for today depends on it, and so does the timesheet.",
    since: { iso: a.date, word: "Today" },
    state: done ? "done" : "open", stateWord: done ? "Checked in"
      : "Open", personId: forHr ? null : a.employeeId,
    involves: forHr ? [a.employeeId, hr] : [a.employeeId, line],
    ownerKey: null, ownerId: owner, how: HOW[a.kind],
    fix: { kind: "steps" }, pay: false,
    record: { href: hrefOf("time-off", "attendance"),
      label: "Open clock-ins today" },
    facts: [{ label: "Day", value: TITLE[a.kind], iso: a.date }] };
};
