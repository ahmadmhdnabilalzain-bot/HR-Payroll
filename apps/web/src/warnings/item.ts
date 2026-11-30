import { hrefOf } from "../demo/route";
import { createT } from "../i18n/t";
import type { Ctx, ItemModel, Resolver } from "../item/types";
import { nameOf } from "../item/util";
import { ruleWord, rungWord } from "./letter";
import { maySee, mayAct, STATUS_KEY } from "./model";
import { eventWord, sickT } from "./sickWords";
import { parseSuggestionId, suggestionsFor } from "./suggest";

/**
 * A warning as an item page (`#/item/warning/<id>`): either a case HR
 * booked (`warn-3`) or a suggestion the attendance rules made
 * (`emp-008:late`). HR's, and the General manager's for a case about
 * HR: the person reads their own case on `#/warnings/<id>`. The page
 * names no pay and no amount. The fix panel holds the actions.
 */
function suggestionItem(c: Ctx, id: string): ItemModel | null {
  const p = parseSuggestionId(id);
  if (p === null) return null;
  const g = suggestionsFor(c.d, c.s, c.time, p.employeeId)
    .find((x) => x.ruleId === p.ruleId);
  const t = createT("en");
  const name = nameOf(c.d, p.employeeId);
  const done = g === undefined;
  return { type: "warning", id, label: t("warnings.itemLabel"),
    title: t("warnings.itemSuggestTitle", { name }),
    what: done ? t("warnings.itemSuggestDone")
      : t("warnings.itemSuggestWhat", { name, count: g.facts.length,
        days: g.windowDays, rule: ruleWord(g.ruleId, "en") }),
    why: t("warnings.itemSuggestWhy"),
    since: g === undefined ? null : { iso: g.lastDate,
      word: t("warnings.lastEvent") },
    state: done ? "done" : "open",
    stateWord: done ? t("warnings.stDecided") : t("warnings.stSuggested"),
    personId: p.employeeId, involves: [], ownerKey: null,
    ownerId: c.d.people.personas().hrId,
    how: [t("warnings.howRead"), t("warnings.howBook")],
    fix: { kind: "warning", id }, fixTitle: t("warnings.fixTitle"),
    record: { href: hrefOf("warnings", "suggest", id),
      label: t("warnings.openSuggestion") },
    pay: false, facts: g === undefined ? [] : g.facts.map((f) => ({
      label: t("warnings.event"), value: ruleWord(g.ruleId, "en"),
      iso: f.date })) };
}

export const warningItem: Resolver = (c: Ctx, id: string):
  ItemModel | null => {
  if (!maySee(c.s)) return null;
  if (id.includes(":")) return suggestionItem(c, id);
  const k = c.s.warnCases.find((x) => x.id === id);
  if (k === undefined) return null;
  const t = createT("en");
  const name = nameOf(c.d, k.employeeId);
  const open = k.status === "booked" || (k.status === "issued" &&
    k.grievance !== null && k.outcome === null);
  const word = t(STATUS_KEY[k.status]);
  const sick = sickT("en");
  const mine = k.sick !== undefined;
  return { type: "warning", id, label: t("warnings.itemLabel"),
    title: t("warnings.itemCaseTitle", { name, ref: k.reference }),
    what: mine ? sick("itemWhat", { name }) : t("warnings.itemCaseWhat", {
      name, rung: rungWord(k.rung, "en"), rule: ruleWord(k.ruleId, "en") }),
    why: open ? mine && k.status === "booked" ? sick("itemWhyBooked")
      : t(k.status === "booked" ? "warnings.itemWhyBooked"
        : "warnings.itemWhyGrievance") : word,
    since: { iso: k.bookedOn, word: t("warnings.booked") },
    state: open ? "open" : "done", stateWord: word,
    personId: k.employeeId, involves: [], ownerKey: null,
    ownerId: mayAct(c.d, c.s, k.employeeId) ? null
      : c.d.people.personas().hrId,
    how: mine ? [sick("itemHow1"), sick("itemHow2")]
      : [t("warnings.howStatement"), t("warnings.howSignOff")],
    fix: { kind: "warning", id }, fixTitle: t("warnings.fixTitle"),
    record: { href: hrefOf("warnings", k.id),
      label: t("warnings.openCase") },
    pay: false, facts: k.events.map((e) => ({
      label: eventWord("en", e.kind), value: "", iso: e.on })) };
};
