import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { jobsOf, mayOpen, stepWord } from "./model";

/**
 * A paper original as an item page (`#/item/desk/courier.<job>`). The
 * page names the letter, who it is for, where it goes and the next
 * step; it never shows the letter's contents or any pay.
 */
export function courierItem(c: Ctx, id: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const j = jobsOf(dc, c.s).find((x) => x.id === id);
  if (j === undefined) return null;
  const day = (iso: string): string => formatDate(iso, "en");
  return { type: "desk", id: `courier.${id}`, label: "Paper letter",
    title: `${j.title}: ${dc.name(j.employeeId)}`,
    what: `Goes to ${j.destination}. Signed in ink by ${j.signer}; due ` +
      `${day(j.dueOn)}, ${j.by === "hand" ? "by hand" : "by courier"}.`,
    why: "Some letters must reach the receiver as a signed original. " +
      "Each step is recorded so nothing waits unseen.",
    since: { iso: j.done[0]?.on ?? dc.asOf, word: "First step" },
    state: j.next === null ? "done" : "open",
    stateWord: j.next === null ? "Delivered" : j.state === "late"
      ? `Late: next is ${stepWord(j.next).toLowerCase()}`
      : `Next: ${stepWord(j.next).toLowerCase()}`,
    personId: j.employeeId, involves: [j.employeeId],
    ownerKey: null, ownerId: null,
    how: j.next === null ? [] : ["Print the letter on the letterhead.",
      "Have it signed in ink and stamped.",
      "Send it, then mark delivered when the receiver has it."],
    fix: { kind: "steps" }, fixTitle: "What is left",
    record: { href: hrefOf("desk", "courier", j.id),
      label: "Open the letter" },
    pay: false, facts: j.done.map((x) => ({ label: stepWord(x.step),
      value: "Done", iso: x.on })) };
}
