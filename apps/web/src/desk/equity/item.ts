import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { mayOpen, planOf, plansOf } from "./model";

/**
 * A share plan as an item page (`#/item/desk/equity.<plan>`): units
 * and dates only in its words, never an amount (the page shows the
 * amounts through the masked figure). HR and the General manager only;
 * a pay item, so the IT manager never sees it.
 */
export function planItem(c: Ctx, id: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const x = planOf(plansOf(dc, c.s), id);
  if (x === undefined) return null;
  const d = (iso: string): string => formatDate(iso, "en");
  return { type: "desk", id: `equity.${id}`, label: "Share plan",
    title: x.plan.name,
    what: `${String(x.holders.length)} holders, ${String(x.totalUnits)} ` +
      `units granted, ${String(x.totalVested)} vested as at ` +
      `${d(dc.asOf)}. The unit price was entered by ${x.plan.priceBy} ` +
      `on ${d(x.plan.priceOn)}.`,
    why: "The finance team enters the price and the pool. This page " +
      "only multiplies and shares; it values nothing itself.",
    since: { iso: x.plan.priceOn, word: "Price entered" },
    state: x.reviewedOn === null ? "open" : "done",
    stateWord: x.reviewedOn === null ? "Not yet reviewed"
      : `Reviewed ${d(x.reviewedOn)}`,
    personId: null, involves: [], ownerKey: null, ownerId: null,
    how: x.reviewedOn === null ? ["Check the price and its date with " +
      "finance.", "Mark the statement reviewed."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "equity", id),
      label: "Open the share plan" },
    pay: true, facts: x.holders.map((h) => ({ label: h.name,
      value: `${String(h.vested)} of ${String(h.granted)} units vested`,
      iso: h.grantedOn })) };
}
