import { formatDate } from "../i18n/format";
import { hrefOf } from "../demo/route";
import type { Resolver } from "../item/types";
import { canSeePerson } from "./access";
import { healthOf } from "./select";
import { learnView, viewerOf } from "./store";

/**
 * One person's course as an item page (`#/item/learning/<person>:
 * <course>`): where it stands, what is needed and, for someone who may
 * confirm, the confirm and decline in place. A hand-typed link is cut
 * by the same rule as the lists: a person who may not see the person's
 * learning gets "missing", the same as a course that does not exist.
 */
export const learningItem: Resolver = (c, id) => {
  const [personId, courseId] = id.split(":");
  if (personId === undefined || courseId === undefined) return null;
  const view = learnView(c.d, c.s);
  const v = viewerOf(c.d, c.s);
  const e = view.enrol(personId, courseId);
  const course = view.course(courseId);
  const who = view.person(personId);
  if (e === undefined || course === undefined || who === undefined ||
    !canSeePerson(v, personId)) return null;
  const h = healthOf(view, e);
  const waits = e.state === "review";
  const word = { valid: "Complete", expiring: "Complete, lapsing soon",
    expired: "Lapsed", review: "Waiting to be confirmed",
    overdue: "Overdue", open: "To do" }[h];
  const on = e.claim?.on ?? e.completedOn;
  return { type: "learning", id, label: "Learning", title: course.title.en,
    what: `${who.name.en}: ${word.toLowerCase()}.` +
      (e.dueOn === null ? "" : ` Due ${formatDate(e.dueOn, "en")}.`),
    why: course.mandatory ? "This course is required, so a lapse or a " +
      "missed due day is followed up." : "This course is optional.",
    since: { iso: e.assignedOn, word: "Assigned" },
    state: h === "valid" || h === "expiring" ? "done" : "open",
    stateWord: word, personId, involves: [personId, e.assignedBy],
    ownerKey: null, ownerId: null,
    how: waits ? ["Open the proof the person attached.",
      "Confirm it, or decline with a reason the person can act on."]
      : ["The person marks the course complete and attaches proof.",
        "A manager or HR then confirms it."],
    fix: { kind: "learning", id },
    record: { href: hrefOf("learning", "person", personId),
      label: "Open the person's learning" }, pay: false,
    facts: on === null ? [] : [{ label: waits ? "Marked complete"
      : "Completed", value: course.title.en, iso: on }] };
};
