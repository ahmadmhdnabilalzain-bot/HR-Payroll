import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { mayOpen, owing, percentWords, standingOf, standings }
  from "./model";

/**
 * A vendor's month as an item page (`#/item/desk/vendors.<id>`): hours
 * agreed and counted, never an amount in its words (the page shows the
 * amount through the masked figure). HR and the General manager only; a
 * pay item, so the IT manager never sees it.
 */
export function vendorItem(c: Ctx, id: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const x = standingOf(standings(dc, c.s), id);
  if (x === undefined) return null;
  const asked = x.proposedTaskId !== null;
  return { type: "desk", id: `vendors.${id}`, label: "Vendor check",
    title: `${x.vendor.name}: ${x.vendor.service}`,
    what: `${String(x.checked)} of ${String(x.contracted)} agreed hours ` +
      `counted at the door, ${percentWords(x.coverageTenths)} in 100; ` +
      `the agreement says ${String(x.vendor.slaPercent)}.`,
    why: "A vendor is paid for the hours in its agreement. Hours not " +
      "covered are shown against the invoice for finance to decide.",
    since: { iso: x.from, word: "Counted from" },
    state: owing(x) && x.answer === null ? "open" : "done",
    stateWord: x.met ? "At or above the agreed share"
      : x.answer === "signed-off" ? "Deduction signed off by finance"
        : x.answer === "declined" ? "Deduction declined by finance"
          : asked ? "Proposed to finance, waiting" : "Below the agreed share",
    personId: null, involves: [], ownerKey: null, ownerId: null,
    how: owing(x) && x.answer === null ? [
      "Check the short days against the agreement.",
      "Propose the deduction to finance, as a task.",
      "Record finance's answer when it comes."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "vendors", id),
      label: "Open the vendor check" },
    pay: true, facts: x.shortDays.map((y) => ({
      label: `Short on ${formatDate(y.date, "en")}`,
      value: `${String(y.people)} people, ${String(y.hours)} hours ` +
        `(${String(y.short)} short)`, iso: y.date })) };
}
