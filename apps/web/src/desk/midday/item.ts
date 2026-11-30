import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { demoWeather } from "./demo-adapter";
import { dayOf, mayOpen, picture } from "./model";

/**
 * A day on the midday-break page as an item page
 * (`#/item/desk/midday.<day>`). HR and the General manager only: it
 * lists who was scheduled. Evidence, not a finding.
 */
export function middayItem(c: Ctx, day: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const x = dayOf(picture(dc, c.s, demoWeather(dc.asOf)), day);
  if (x === undefined) return null;
  return { type: "desk", id: `midday.${day}`,
    label: "Midday-break evidence",
    title: `Midday-break evidence: ${formatDate(day, "en")}`,
    what: `Heat index ${String(x.heat)}, at or over the company's ` +
      `setting. ${String(x.shifts.length)} outdoor-role shifts were ` +
      "scheduled across the break window.",
    why: "The company keeps evidence of what was scheduled on hot days. " +
      "It makes no claim about any rule.",
    since: { iso: day, word: "Day" },
    state: x.step === null ? "open" : "done",
    stateWord: x.step === null ? "To record" : "Step recorded",
    personId: null, involves: [], ownerKey: null, ownerId: null,
    how: x.step === null ? ["Check the roster for the day.",
      "Record what was done: break scheduled, shift moved, or outdoor " +
      "work none."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "midday", day), label: "Open the day" },
    pay: true, facts: [] };
}
