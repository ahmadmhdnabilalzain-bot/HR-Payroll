import type { HomeNotification } from "../demo/data/home-types";
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { itemHref } from "../item/href";
import { world, type FineView, type World } from "./model";
import { dueReminders } from "./reminders";
import { seesFine, visibleFines } from "./see";
import { dayWord } from "./words";

type S = Pick<DemoState, "role" | "fleetLog">;

/** Fines HR still has to act on: no driver, undecided, or disputed. */
export const needsHr = (f: FineView): boolean => f.status === "new" ||
  f.status === "driver-notified" || f.status === "disputed";

/** Fines open for the person they are about (not yet settled). */
export const openForDriver = (f: FineView): boolean =>
  f.status !== "closed" && f.status !== "recovered" &&
  f.status !== "paid-by-company";

/** Fines (or recoveries) waiting for the General manager's sign-off. */
export const waitingSignoff = (w: World): FineView[] =>
  w.fines.filter((f) => f.waiting !== null);

/**
 * The "Fleet" counter, its own number and never part of "Waiting for a
 * decision": for HR the fines to act on and the reminders due; for the
 * General manager the sign-offs waiting; for a manager or an employee
 * their own open fines. The IT manager has none.
 */
export function forFleetCount(d: DemoData, s: S): number {
  if (s.role === "it") return 0;
  const w = world(d, s);
  if (s.role === "hr") {
    return w.fines.filter(needsHr).length + dueReminders(d, w).length;
  }
  if (s.role === "gm") return waitingSignoff(w).length;
  return visibleFines(d, s, w).filter(openForDriver).length;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

const note = (me: string, id: string, title: string, body: string,
  on: string, href: string): HomeNotification & { href: string } => ({
  id, assigneeId: me, title, body, read: false, level: "info",
  createdOn: { iso: on, display: `${Number(on.slice(8))} ${
    MONTHS[Number(on.slice(5, 7)) - 1] ?? ""}` },
  agoText: "Today", source: { kind: "request", id }, target: href, href });

/**
 * The bell. The driver is told by the system the day a fine is found
 * (no amount is written in the note); HR hears of a fine with no driver
 * and of the day's reminders in one line; the General manager of each
 * sign-off waiting.
 */
export function fleetNotes(d: DemoData, s: S)
  : (HomeNotification & { href: string })[] {
  if (s.role === "it") return [];
  const me = personFor(d, s.role);
  const w = world(d, s);
  const on = d.people.asOf;
  const out: (HomeNotification & { href: string })[] = [];
  for (const f of w.fines) {
    const href = itemHref("fine", f.id);
    if (f.driverId === me && f.notifiedOn !== null &&
      openForDriver(f) && seesFine(d, s, f)) {
      out.push(note(me, `fleet-fine:${f.id}`,
        `Traffic fine on ${d.fleet.plateText(f.vehicle.plate)}`,
        `${f.fine.offence}, ${f.fine.place}, ${dayWord(f.fine.at)}. ` +
        "Open it to see what happens next.", f.notifiedOn, href));
    }
    if (s.role === "hr" && f.how === "none" && f.status === "new") {
      out.push(note(me, `fleet-nodriver:${f.id}`,
        "A fine has no driver on record", `${f.fine.offence}, ${
          dayWord(f.fine.at)}. Pick the driver.`, f.fine.receivedOn, href));
    }
    if (s.role === "gm" && f.waiting !== null) {
      out.push(note(me, `fleet-sign:${f.id}:${f.waiting}`, f.waiting ===
        "payable" ? "Sign-off waiting: pay a traffic fine"
        : "Sign-off waiting: recovery proposal", `${f.fine.offence}, ${
          d.fleet.plateText(f.vehicle.plate)}.`, on, href));
    }
  }
  if (s.role === "hr") {
    const n = dueReminders(d, w).length;
    if (n > 0) {
      out.push(note(me, `fleet-due:${n}`, `Fleet: ${n} reminder${
        n === 1 ? "" : "s"} due`, "Papers, services, early-payment " +
        "windows and driving licences.", on, hrefOf("fleet",
        "reminders")));
    }
  }
  return out;
}
