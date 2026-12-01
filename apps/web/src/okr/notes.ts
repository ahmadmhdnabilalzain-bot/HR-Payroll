import type { HomeNotification } from "../demo/data/home-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { itemHref } from "../item/href";
import { personFor } from "../demo/time-off";
import { shortDay } from "./fmt";
import type { Kr } from "./model";
import { needing } from "./select";
import { okrView, viewerOf, visibleView } from "./store";

/**
 * The OKRs' own counter and bell notes. Both are about the viewer's own
 * key results: at risk (the detector's reasons are in the note) or due
 * the weekly check-in, and a nudge someone sent. They never join
 * "Waiting for a decision": nothing here is a decision. A note opens the
 * item page of the key result (`#/item/okr/<id>`), where the check-in
 * can be made in place. A personal objective's title is never put in a
 * note's words (the note says "a personal key result").
 */

/** My key results at risk or due a check-in: the list behind "OKRs". */
export function okrNeeding(d: DemoData, s: DemoState): Kr[] {
  const v = visibleView(okrView(d, s), viewerOf(d, s));
  return needing(v, personFor(d, s.role));
}

/** "OKRs": my key results at risk or due a check-in. */
export function okrCount(d: DemoData, s: DemoState): number {
  return okrNeeding(d, s).length;
}

export function okrNotes(d: DemoData, s: DemoState)
  : (HomeNotification & { href: string })[] {
  const viewer = viewerOf(d, s);
  const v = visibleView(okrView(d, s), viewer);
  const me = viewer.me;
  const day = (iso: string) => ({ iso, display: shortDay(iso) });
  const out: (HomeNotification & { href: string })[] = [];
  const at = v.asOf;
  for (const k of needing(v, me)) {
    const personal = k.level === "personal";
    const risk = k.status === "at-risk";
    const what = personal ? "a personal key result" : k.title;
    out.push({ id: `note-okr-${k.id}-${risk ? "risk" : "due"}`,
      assigneeId: me, createdOn: day(at), agoText: "Today",
      level: risk ? "action" : "info",
      title: risk ? `At risk: ${what}` : `Check-in due: ${what}`,
      body: risk ? k.reasonTexts.join(" ") : "It has been a week since " +
        "the last check-in. One tap, a number and a line.",
      read: false, source: { kind: "okr", id: k.id },
      target: itemHref("okr", k.id), href: itemHref("okr", k.id) });
  }
  for (const e of s.okrLog) {
    if (e.kind !== "nudge" || e.toId !== me) continue;
    const k = v.kr(e.krId);
    if (k === undefined) continue;
    const from = d.people.person(e.by)?.name.en ?? "Someone";
    out.push({ id: `note-okr-nudge-${String(e.seq)}`, assigneeId: me,
      createdOn: day(e.on), agoText: at === e.on ? "Today" : shortDay(e.on),
      level: "action", title: `${from} asked for a check-in`,
      body: k.level === "personal" ? "On a personal key result."
        : `On ${k.title}.`, read: false,
      source: { kind: "okr", id: k.id }, target: itemHref("okr", k.id),
      href: itemHref("okr", k.id) });
  }
  return out;
}
