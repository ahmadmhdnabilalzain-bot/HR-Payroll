import { hrefOf } from "../demo/route";
import type { Ctx, ItemModel, Resolver } from "../item/types";
import { nameOf } from "../item/util";
import { maySee, shownOn } from "./model";
import { en, EVENT_KEY, STATUS_KEY } from "./words";

/**
 * A suspension as an item page (`#/item/suspension/<id>`). HR's and
 * the General manager's. It names no pay and no amount; the fix panel
 * holds the actions. The IT role does not open it.
 */
export const suspensionItem: Resolver = (c: Ctx, id: string):
  ItemModel | null => {
  if (!maySee(c.s) || (c.s.role !== "hr" && c.s.role !== "gm")) return null;
  const k = c.s.suspCases.find((x) => x.id === id);
  if (k === undefined) return null;
  const name = nameOf(c.d, k.employeeId);
  const word = en(STATUS_KEY[shownOn(k, c.d.people.asOf)]);
  const open = k.status === "open" || k.status === "signed";
  return { type: "suspension", id, label: en("itemLabel"),
    title: en("itemTitle", { ref: k.reference, name }),
    what: en("itemWhat", { name, status: word.toLowerCase() }),
    why: k.status === "open" ? en("itemWhyOpen")
      : open ? en("itemWhyOn") : word,
    since: { iso: k.openedOn, word: en("rOpened") },
    state: open ? "open" : "done", stateWord: word,
    personId: k.employeeId, involves: [], ownerKey: null,
    ownerId: null,
    how: [en(k.status === "open" ? "itemHowGm" : "itemHowHr")],
    fix: { kind: "suspension", id }, fixTitle: en("itemFix"),
    record: { href: hrefOf("suspension", k.id),
      label: en("openFile") },
    pay: false, facts: k.events.map((e) => ({
      label: en(EVENT_KEY[e.kind]), value: "", iso: e.on })) };
};
