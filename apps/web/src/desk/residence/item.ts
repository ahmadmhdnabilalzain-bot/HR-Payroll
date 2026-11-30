import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, isOffice, type Viewer } from "../ctx";
import { daysOf, mayOpen, picture } from "./model";

/**
 * A declared trip as an item page (`#/item/desk/residence.<trip>`). The
 * person who declared it, HR and the General manager only. Its words
 * name the dates and the days, never a place.
 */
export function residenceItem(c: Ctx, ref: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const pic = picture(dc, c.s);
  const t = pic.rows.flatMap((r) => r.trips).find((x) => x.ref === ref);
  if (t === undefined) return null;
  if (!isOffice(v) && t.personId !== v.me) return null;
  const n = daysOf(t, pic.setting, dc.asOf);
  const to = t.to === null ? "still away" : formatDate(t.to, "en");
  return { type: "desk", id: `residence.${ref}`, label: "Declared trip",
    title: `Declared trip from ${formatDate(t.from, "en")}`,
    what: `Declared by ${dc.name(t.personId)}: leaving ` +
      `${formatDate(t.from, "en")}, return ${to}. It adds ${String(n)} ` +
      "days away inside the look-back.",
    why: "Days away are counted against the company's own limit, which " +
      "the company sets; the PRO confirms the rule.",
    since: { iso: t.from, word: "Left" },
    state: t.to === null ? "open" : "done",
    stateWord: t.to === null ? "Still away" : "Returned",
    personId: t.personId, involves: [], ownerKey: null, ownerId: null,
    how: t.to === null ? ["The person records the return day on " +
      "their own seat."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "residence"), label: "Open the page" },
    pay: true, facts: [] };
}
