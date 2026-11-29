import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { hiresOf, planOf, progressWord, visibleHires } from "./model";

/**
 * A new starter's first weeks as an item page
 * (`#/item/desk/landing.<key>`). The seat rule is applied here: a seat
 * that may not see the plan reads "missing", like a plan that does not
 * exist.
 */
export function landingItem(c: Ctx, key: string, _v: Viewer)
  : ItemModel | null {
  const dc = ctxOf(c.d, c.s, c.time);
  const hire = visibleHires(dc, hiresOf(dc)).find((h) => h.key === key);
  if (hire === undefined) return null;
  const plan = planOf(dc, c.s, hire);
  const open = plan.rows.filter((r) => r.state !== "done");
  return { type: "desk", id: `landing.${key}`, label: "First weeks",
    title: `First weeks: ${hire.name}`,
    what: `${hire.role}, starting ${formatDate(hire.startOn, "en")}. ` +
      `${progressWord(plan)}.`,
    why: "A new starter's first weeks are many small steps owned by " +
      "different people. One list shows who owes what, and by when.",
    since: { iso: hire.startOn, word: "Starts" },
    state: open.length === 0 ? "done" : "open",
    stateWord: open.length === 0 ? "All steps done"
      : plan.overdue > 0 ? "Some steps are late" : "On the way",
    personId: hire.personId,
    involves: [hire.managerId, ...(hire.personId === null ? []
      : [hire.personId])],
    ownerKey: null, ownerId: hire.managerId,
    how: open.slice(0, 4).map((r) =>
      `${r.step.title} (${r.ownerWord}, due ` +
      `${formatDate(r.dueOn, "en")}).`),
    fix: { kind: "steps" },
    fixTitle: "What is left",
    record: { href: hrefOf("desk", "landing", hire.key),
      label: "Open the plan" },
    pay: false, facts: plan.rows.filter((r) => r.doneOn !== null)
      .map((r) => ({ label: r.step.title, value: "Done",
        iso: r.doneOn! })) };
}
