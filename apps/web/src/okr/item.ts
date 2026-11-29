import type { Resolver } from "../item/types";
import { metricLine } from "./fmt";
import { krHref, WORD } from "./parts";
import { okrView, viewerOf, visibleView } from "./store";

/**
 * A key result as an item page (`#/item/okr/<key result id>`): what it
 * measures, why it needs attention (the detector's reasons with their
 * numbers), since when, how to fix it with the check-in in place, who
 * owns it, and its history (the check-ins are its dated facts). The
 * visibility rule is applied here: a key result the viewer may not see
 * is "missing", the same as one that does not exist.
 */
export const okrItem: Resolver = (c, id) => {
  const v = visibleView(okrView(c.d, c.s), viewerOf(c.d, c.s));
  const k = v.kr(id);
  const o = k === undefined ? undefined : v.obj(k.objectiveId);
  if (k === undefined || o === undefined) return null;
  const closed = v.cycle(k.cycleId)?.state === "closed";
  const open = !closed && (k.status === "at-risk" ||
    (k.due && k.status !== "done"));
  const why = k.reasonTexts.length > 0 ? k.reasonTexts.join(" ")
    : k.due ? "It has been a week since the last check-in. A short " +
      "update each week is how slipping work is found early."
      : "A key result is checked in weekly so that slipping work is found " +
        "early.";
  return { type: "okr", id, label: "Key result", title: k.title,
    what: `${o.title}. ${metricLine(k)}. State: ${WORD[k.status]
      .toLowerCase()}.`, why,
    since: { iso: k.lastOn, word: "Last check-in" },
    state: open ? "open" : "done",
    stateWord: open ? (k.status === "at-risk" ? "At risk"
      : "Check-in due") : WORD[k.status],
    personId: k.ownerId, involves: [k.ownerId, o.ownerId,
      ...o.contributors], ownerKey: "okr-check-in", ownerId: k.ownerId,
    how: ["Open the key result and look at the numbers.",
      "Give the new number, how confident you are and a line.",
      "Attach a task if something is in the way, or ask for help below."],
    fix: { kind: "okr", krId: id },
    record: { href: krHref(id), label: "Open the key result" }, pay: false,
    facts: k.checkIns.slice(0, 6).map((x) => ({ label: "Check-in",
      value: x.comment === "" ? "No comment" : x.comment, iso: x.on })) };
};
