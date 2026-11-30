import { visibleIds } from "../../demo/time-off";
import { maySchedule } from "../../meetings/access";
import { findNamed } from "./text";
import type { ActionDef, Offer } from "./types";

const OWN = ["schedule", "book", "arrange", "plan", "set", "new", "make",
  "meeting", "meetings", "call", "with", "a", "an", "the", "up", "my",
  "please", "me", "one-to-one", "one", "to"];

/**
 * "Schedule a meeting" (and "schedule a meeting with Ahmad"): opens the
 * meeting form, with that person already invited. Nothing is sent until
 * the form is sent, so the offer only opens a page.
 */
export const scheduleMeeting: ActionDef = {
  id: "schedule-meeting",
  examples: ["Schedule a meeting", "Schedule a meeting with Ahmad"],
  can: (c) => maySchedule(c.state),
  offers(c, q) {
    if (!q.has("schedule", "book", "arrange", "plan") ||
      !q.has("meeting", "meetings")) return [];
    const left = q.rest(...OWN);
    const people = visibleIds(c.data, c.state).flatMap((id) => {
      const p = c.data.people.person(id);
      return p === null || p.status === "left" ? []
        : [{ id, name: p.name[c.lang], names: [p.name.en, p.name.ar] }];
    });
    const found = left.length === 0 ? [] : findNamed(left, people);
    const plain: Offer = { key: "meeting:new", icon: "calendar",
      changesState: false, score: 130, title: "Schedule a meeting",
      preview: "Opens the meeting form. Nothing is sent until you press " +
        "Send.", run: () => c.go("meetings", "new") };
    return [plain, ...found.map((f): Offer => ({
      key: `meeting:with:${f.item.id}`, icon: "calendar",
      changesState: false, score: 140 + f.score,
      title: `Schedule a meeting with ${f.item.name}`,
      preview: "Opens the meeting form with the person already invited. " +
        "Nothing is sent until you press Send.",
      run: () => c.go("meetings", "new", "with", f.item.id) }))];
  },
};
