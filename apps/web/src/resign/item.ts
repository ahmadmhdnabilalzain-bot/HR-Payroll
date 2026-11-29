import { createT } from "../i18n/t";
import type { Resolver } from "../item/types";
import { dayLong, rowHref, rowsOf, statusText, stepText } from "./model";

/**
 * A resignation as an item page (`#/item/resign/<id>`): what it is,
 * why it needs a decision, since when, the decision in place for the
 * person whose step waits, who owns it, and its history (each step's
 * mark is a dated fact). Reads both kinds of row: a resignation an
 * employee sent and an ending HR recorded.
 */
export const resignItem: Resolver = (c, id) => {
  const r = rowsOf(c.d, c.s).find((x) => x.id === id);
  if (r === undefined) return null;
  const t = createT("en");
  const nm = (p: string) => c.d.people.person(p)?.name.en ?? p;
  const p = r.progress;
  const open = p.phase === "waiting";
  const how = open ? [t("resign.howRead"), t("resign.howDecide",
    { word: p.current!.verb === "accept" ? t("resign.accept")
      : t("resign.signOff") })]
    : [t("resign.howNothing")];
  return { type: "resign", id, label: t("resign.itemLabel"),
    title: t("resign.itemTitle", { name: r.name }),
    what: t("resign.itemWhat", { name: r.name, job: r.jobText,
      day: dayLong(r.lastDay), days: r.noticeDays }),
    why: open ? t("resign.itemWhy", { step: stepText(r, t),
      name: nm(p.current!.personId) }) : statusText(c.d, r, t),
    since: { iso: r.sentOn, word: t("resign.sent") },
    state: open ? "open" : "done",
    stateWord: statusText(c.d, r, t),
    personId: r.employeeId,
    involves: [r.employeeId, ...r.chain.map((x) => x.personId)],
    ownerKey: null, ownerId: p.current?.personId ?? null, how,
    fix: { kind: "resign", id },
    fixTitle: open ? t("resign.fixTitle") : t("resign.fixDone"),
    record: { href: rowHref(r), label: t("resign.openRecord") },
    pay: false,
    facts: p.marks.map((m) => ({ label: m.verdict === "withdrawn"
      ? t("resign.withdrawn") : m.verdict === "declined"
        ? t("resign.declined") : t("resign.signedOff"),
    value: nm(m.by), iso: m.on })) };
};
