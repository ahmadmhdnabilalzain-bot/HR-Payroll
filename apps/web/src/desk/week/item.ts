import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { lastEntry } from "../log";
import { hm, IDEA, mayRead, parseKey, summaryWords, weekOf } from "./model";

/**
 * A week a person sent (`#/item/desk/week.<person>_<Monday>`): the
 * summary and the day-by-day facts, read now from the records. Only the
 * person, their approver, and HR or the General manager may open it.
 */
export function weekItem(c: Ctx, key: string, _v: Viewer)
  : ItemModel | null {
  const k = parseKey(key);
  if (k === null || c.time === null) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const sent = lastEntry(c.s, IDEA, "week-send", key);
  if (sent === null || !mayRead(dc, k.employeeId)) return null;
  const w = weekOf(dc, c.time.days, k.employeeId, k.monday);
  const approver = dc.person(k.employeeId)?.approverId ?? null;
  return { type: "desk", id: `week.${key}`, label: "A week sent",
    title: `${dc.name(k.employeeId)}: week of ` +
      formatDate(k.monday, "en"),
    what: summaryWords(w),
    why: "A person sent their own week to the one who decides their " +
      "requests, so it is read in one place.",
    since: { iso: sent.on, word: "Sent" }, state: "done",
    stateWord: "Sent", personId: k.employeeId,
    involves: approver === null ? [k.employeeId]
      : [k.employeeId, approver], ownerKey: null, ownerId: approver,
    how: w.tasks.map((t) => `${t.title}: ${t.phase === "done" ? "done"
      : t.phase === "overdue" ? "late" : "open"}.`),
    fix: { kind: "steps" }, fixTitle: "Tasks due that week",
    record: { href: hrefOf("desk", "week", key), label: "Open the week" },
    pay: false, facts: w.days.filter((x) => x.minutes > 0).map((x) => ({
      label: `${x.name} ${formatDate(x.date, "en")}`,
      value: `${hm(x.minutes)} clocked`, iso: x.date })) };
}
