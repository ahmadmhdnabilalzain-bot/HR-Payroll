import { hrefOf } from "../demo/route";
import type { Ctx, ItemModel, Resolver } from "../item/types";
import { hoursText } from "./hours";
import { seesSheets } from "./model";
import { makeTx } from "./strings";

/**
 * A temp timesheet as an item page (`#/item/tempsheet/<id>`): the hours
 * a manager entered for one temp and week, waiting for HR or the
 * General manager to sign off or decline. It names hours, never a rate
 * or an amount. The fix panel holds the actions.
 */
export const sheetItem: Resolver = (c: Ctx, id: string):
  ItemModel | null => {
  if (!seesSheets(c.s)) return null;
  const x = c.s.tmpSheets.find((y) => y.id === id);
  if (x === undefined) return null;
  const tx = makeTx("en");
  const w = c.s.tmpWorkers.find((y) => y.id === x.workerId);
  const open = x.status === "submitted";
  const last = x.events[x.events.length - 1];
  return { type: "tempsheet", id, label: tx("itemLabel"),
    title: tx("itemTitle", { ref: x.ref, name: w?.name ?? "" }),
    what: tx("itemWhat", { h: hoursText(x.minutes), date: x.weekStart }),
    why: open ? tx("itemWhyOpen") : tx(x.status === "signed"
      ? "stSigned" : "stDeclined"),
    since: last === undefined ? null : { iso: last.on,
      word: tx("itemSince") },
    state: open ? "open" : "done",
    stateWord: tx(x.status === "submitted" ? "stWaiting"
      : x.status === "signed" ? "stSigned" : "stDeclined"),
    personId: null, involves: [], ownerKey: null,
    ownerId: c.d.people.personas().hrId,
    how: [tx("itemHowRead"), tx("itemHowDecide")],
    fix: { kind: "tempsheet", id }, fixTitle: tx("itemFix"),
    record: { href: hrefOf("tempstaff", "sheets"),
      label: tx("itemOpen") }, pay: false,
    facts: x.events.map((e) => ({ label: tx(`ev_${e.kind}`), value: "",
      iso: e.on })) };
};
