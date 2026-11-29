import { hm } from "../absence/classify";
import { hrefOf } from "../demo/route";
import type { Ctx, ItemModel, Resolver } from "../item/types";
import { nameOf } from "../item/util";
import { personFor } from "../demo/time-off";
import { parseShortId } from "./notes";
import { shortDaysOf } from "./flags";
import { shortKey } from "./state";

/**
 * The item page of a day below the standard hours
 * (`#/item/shortfall/<person>:<date>`). HR marks it justified (the flag
 * clears, no pay effect) or not justified (it counts as the client's
 * policy says; with no policy set, no deduction). The person's own
 * words and the file name stay with the day and show here. No amount.
 */
export const shortfallItem: Resolver = (c: Ctx, id: string):
  ItemModel | null => {
  const a = parseShortId(id);
  if (a === null || c.d.people.person(a.employeeId) === null) return null;
  const { d, s } = c;
  // IT sees nothing of a person's hours or words.
  if (s.role === "it") return null;
  // The words and the file are private to HR and the person; anyone
  // else who may open the page reads only that a reason came.
  const own = s.role === "hr" || personFor(d, s.role) === a.employeeId;
  const note = s.shortNotes[shortKey(a.employeeId, a.date)];
  const row = (shortDaysOf(d, s).get(a.employeeId) ?? []).find((x) =>
    x.date === a.date);
  const justified = note?.decision?.status === "justified";
  if (row === undefined && note === undefined) return null;
  const name = nameOf(d, a.employeeId);
  const decided = note?.decision ?? null;
  const stateWord = decided === null ? "Waiting for HR"
    : decided.status === "justified" ? "Justified" : "Not justified";
  const worked = row === undefined ? "" : `${hm(row.worked)} of ` +
    hm(row.standard);
  return { type: "shortfall", id, label: "Hours below the standard",
    title: `Hours below the standard: ${name}, ${a.date}`,
    what: `${name} worked ${worked || "less than the standard day"} on ` +
      `${a.date}.`,
    why: "A day below the standard is flagged for HR, not turned into a " +
      "deduction by a guess. HR marks it justified or not justified; " +
      "what a not justified day costs is the client's policy, and with " +
      "no policy set it costs nothing.",
    since: { iso: a.date, word: "Day" },
    state: decided !== null ? "done" : "open", stateWord,
    personId: a.employeeId, involves: [a.employeeId],
    ownerKey: null, ownerId: d.people.personas().hrId,
    how: ["Read the person's reason, if one came.",
      "Mark the day justified (the flag clears) or not justified."],
    fix: { kind: "shortfall", employeeId: a.employeeId, date: a.date },
    fixTitle: "Is this day justified?", pay: false,
    record: { href: hrefOf("time-off", "attendance"),
      label: "Open attendance today" },
    facts: [
      { label: "Worked", value: worked || "Under the standard",
        iso: a.date },
      ...(note === undefined || note.reason === "" ? []
        : own ? [{ label: "Reason sent", value: note.reason,
          iso: note.sentOn }]
          : [{ label: "Reason received", value: "Yes",
            iso: note.sentOn }]),
      ...(!own || note?.fileName == null ? [] : [{ label: "File",
        value: note.fileName, iso: note.sentOn }]),
      ...(decided === null || justified === undefined ? [] : [{
        label: stateWord, value: `Marked on ${decided.on}`,
        iso: decided.on }])] };
};
