import { hrefOf } from "../demo/route";
import type { Ctx, Fact, ItemModel, Resolver } from "../item/types";
import { FINE_TEXT, fineById, vehicleById, world, type FineView }
  from "./model";
import { allReminders, KIND_WORD, type Reminder } from "./reminders";
import { dayWord, kmText, momentWord } from "./words";
import { theEmployer } from "../tenant/say";

/**
 * The item page's three fleet types (vehicle, fine, fleet-reminder).
 * Each is a pure model, like the others in src/item/: what it is, why it
 * matters, who owns it and what to do. The fix is the fleet panel
 * (FleetFix). None of them is pay, so the IT manager never opens them
 * (item/access.ts), an employee opens only their own and a manager their
 * team's.
 */

const nm = (c: Ctx, id: string | null): string => id === null ? ""
  : c.d.people.person(id)?.name.en ?? id;

/** A company car: plate, holder, papers, service. */
export const vehicle: Resolver = (c, id) => {
  const w = world(c.d, c.s);
  const v = vehicleById(w, id);
  if (v === null) return null;
  const f = c.d.fleet;
  const plate = f.plateText(v.plate);
  const h = v.holder;
  const facts: Fact[] = [
    { label: "Registration ends", value: "Mulkiya",
      iso: v.registrationEndsOn },
    { label: "Insurance ends", value: v.insurer, iso: v.insuranceEndsOn },
    { label: "Last service", value: kmText(v.lastServiceKm),
      iso: v.lastServiceOn },
    ...w.assignments.filter((a) => a.vehicleId === id).flatMap((a) =>
      [{ label: "Given to", value: nm(c, a.employeeId),
        iso: a.from.slice(0, 10) },
      ...(a.to === null ? [] : [{ label: "Taken back",
        value: nm(c, a.employeeId), iso: a.to.slice(0, 10) }])]),
  ];
  const gone = v.status === "disposed";
  return { type: "vehicle", id, label: "Company car",
    title: `${plate}, ${f.vehicleName(v)}`,
    what: `${v.year} ${v.colour} ${f.vehicleName(v)}, ${
      f.statusText[v.status].toLowerCase()}. ${h === null
        ? "Nobody holds it now." : `${nm(c, h.employeeId)} has held it ` +
          `since ${dayWord(h.from)}.`}`,
    why: "A company car has to be registered, insured and serviced on " +
      "time, and given only to someone whose driving licence is valid. " +
      "Whoever holds it answers for how it is used.",
    since: h === null ? { iso: v.statusSince, word: "In this state since" }
      : { iso: h.from.slice(0, 10), word: "Held since" },
    state: gone ? "done" : "open", stateWord: f.statusText[v.status],
    personId: h?.employeeId ?? null, involves: h === null ? []
      : [h.employeeId], ownerKey: "vehicle", ownerId: null,
    how: ["Give the car with the handover checklist: the system checks " +
      "the driving licence on file.", "Take it back with the return " +
      "checklist.", "Registration and insurance are in Documents " +
      "expiring; reminders come before they end."],
    fix: { kind: "fleet", of: "vehicle", id }, fixTitle: "What you can do",
    record: { href: hrefOf("fleet", "vehicles"),
      label: "Open Company cars" }, pay: false, facts };
};

const fineWhy = (f: FineView): string => f.status === "new"
  ? "No one is on record as the driver, so nobody has been told. HR picks " +
    "the driver from the car's history."
  : f.status === "driver-notified"
    ? "The driver has been told in the app. The company decides whether " +
      "it pays the fine or proposes to recover it from the employee."
    : f.status === "disputed"
      ? "A dispute is open with HR; nothing is paid or recovered until it " +
        "is settled."
      : f.waiting !== null ? "A sign-off by the General manager is " +
        "waiting; nothing moves before it."
        : "The decision is made; finance or HR completes it outside this " +
          "page.";

/** A traffic fine: found driver, decision, sign-off. */
export const fine: Resolver = (c, id) => {
  const w = world(c.d, c.s);
  const f = fineById(w, id);
  if (f === null) return null;
  const plate = c.d.fleet.plateText(f.vehicle.plate);
  const done = f.status === "closed" || f.status === "paid-by-company" ||
    f.status === "recovered";
  return { type: "fine", id, label: "Traffic fine",
    title: `${f.fine.offence}, ${plate}`,
    what: `${f.fine.authority} notice ${f.fine.number}: ${f.fine.offence} ` +
      `at ${f.fine.place} on ${momentWord(f.fine.at)}. Driver at the ` +
      `time: ${f.driverId === null ? "no one on record"
        : nm(c, f.driverId)}.`,
    why: fineWhy(f),
    since: { iso: f.fine.receivedOn, word: `Reached ${theEmployer()} on` },
    state: done ? "done" : "open", stateWord: FINE_TEXT[f.status],
    personId: f.driverId, involves: f.driverId === null ? []
      : [f.driverId], ownerKey: "vehicle-fine", ownerId: null,
    how: ["The system found who held the car at that date and time and " +
      "told them in the app.", "HR chooses pay by company or proposes " +
      "recovery from the employee.", "The General manager signs off; " +
      "nothing is paid or deducted before that."],
    fix: { kind: "fleet", of: "fine", id }, fixTitle: "What you can do",
    record: { href: hrefOf("fleet", "fines"), label: "Open Traffic fines" },
    pay: false, facts: [{ label: "Fine", value: f.fine.number,
      iso: f.fine.at.slice(0, 10) },
    { label: `Notice reached ${theEmployer()}`, value: f.fine.authority,
      iso: f.fine.receivedOn }, { label: "Due", value: "As printed",
      iso: f.fine.dueOn },
    ...(f.fine.discountEndsOn === null ? [] : [{ label:
      "Early-payment window ends", value: "As printed",
    iso: f.fine.discountEndsOn }])] };
};

const reminderWhy: Record<Reminder["kind"], string> = {
  registration: "A car with an ended registration cannot be driven on " +
    "the road.",
  insurance: "A car has to be insured with a licensed insurer to be " +
    "licensed or renewed.",
  service: "A late service raises the risk of a breakdown and can void " +
    "the warranty.",
  discount: "The notice prints an early-payment window; after it the " +
    "fine can cost more.",
  licence: "A car may not be given to, or kept by, someone whose driving " +
    "licence has ended." };

/** An automatic reminder: due, or already done. */
export const reminder: Resolver = (c, id) => {
  const w = world(c.d, c.s);
  const r = allReminders(c.d, w).find((x) => x.id === id);
  if (r === undefined) return null;
  const open = r.due;
  return { type: "fleet-reminder", id, label: KIND_WORD[r.kind],
    title: r.title, what: r.detail, why: reminderWhy[r.kind],
    since: { iso: r.dueOn, word: r.daysLeft < 0 ? "Ended on" : "Due on" },
    state: open ? "open" : "done", stateWord: open ? "Due" : "Done",
    personId: r.kind === "licence" || r.kind === "discount"
      ? r.employeeId : null, involves: r.kind === "licence" ||
      r.kind === "discount" ? r.employeeId === null ? [] : [r.employeeId]
      : [], ownerKey: "fleet-reminder", ownerId: null,
    how: r.kind === "registration" || r.kind === "insurance"
      ? ["Start the renewal in Documents expiring.", "Upload the new " +
        "card; the date then drops off the list."]
      : r.kind === "service" ? ["Book the service.", "Record it on the " +
        "car; the next one is worked out."]
        : r.kind === "discount" ? ["Decide who pays the fine before the " +
          "window ends."] : ["Ask the driver for the renewed licence.",
          "A car is not given to someone whose licence has ended."],
    fix: { kind: "fleet", of: "reminder", id }, fixTitle: "What you can do",
    record: { href: hrefOf("fleet", "reminders"),
      label: "Open Fleet reminders" }, pay: false,
    facts: [{ label: open ? "Due" : "Was due", value: KIND_WORD[r.kind],
      iso: r.dueOn }] };
};
