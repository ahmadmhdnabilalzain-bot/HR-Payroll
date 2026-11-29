import { useMemo } from "react";
import type { DemoData } from "../demo/data/types";
import { useDemo, type DemoState } from "../demo/state";
import { personFor, requestRows } from "../demo/time-off";
import { isDone } from "../tasks/model";
import { canSeeObjective, type Viewer } from "./access";
import { buildView, type OkrView } from "./model";

/**
 * The OKR picture for the signed-in person. `okrView` is everything;
 * `visibleView` keeps only what this viewer may open (company and
 * department objectives, and the personal ones the rules allow), so a
 * screen that reads the visible view cannot show more than it should.
 */

/** People with booked leave on the demo's today. */
export function awayToday(d: DemoData, s: DemoState): Set<string> {
  const on = d.people.asOf;
  return new Set(requestRows(d, s).filter((r) => r.state === "booked" &&
    r.startDate <= on && r.endDate >= on).map((r) => r.employeeId));
}

let last: { key: unknown[]; view: OkrView } | null = null;

/** The whole picture, remembered while nothing it reads has changed. */
export function okrView(d: DemoData, s: DemoState): OkrView {
  const away = awayToday(d, s);
  const key = [d.okr, s.okrLog, [...away].sort().join(",")];
  if (last !== null && last.key.every((k, i) => k === key[i])) {
    return last.view;
  }
  const view = buildView({ data: d.okr, log: s.okrLog,
    asOf: d.people.asOf, away });
  last = { key, view };
  return view;
}

/** The people above a person in the line, nearest first. */
export function chainOf(d: DemoData, id: string): string[] {
  const out: string[] = [];
  let at = d.people.person(id)?.approverId;
  while (at !== undefined && at !== "" && !out.includes(at) &&
    out.length < 8) {
    out.push(at);
    at = d.people.person(at)?.approverId;
  }
  return out;
}

export function viewerOf(d: DemoData, s: DemoState): Viewer {
  return { role: s.role, me: personFor(d, s.role), readOnly: s.readOnly,
    chainOf: (id) => chainOf(d, id) };
}

/** The view with only what the viewer may open. */
export function visibleView(view: OkrView, v: Viewer): OkrView {
  const objs = view.objs.filter((o) => canSeeObjective(v, o));
  const ids = new Set(objs.map((o) => o.id));
  const krs = view.krs.filter((k) => ids.has(k.objectiveId));
  const kr = new Set(krs.map((k) => k.id));
  return { ...view, objs, krs,
    initiatives: view.initiatives.filter((x) => kr.has(x.krId)),
    obj: (id) => objs.find((o) => o.id === id),
    kr: (id) => krs.find((k) => k.id === id),
    kids: (id) => objs.filter((o) => o.parentId === id) };
}

/** What an OKR screen reads: the visible view, the viewer, the lot. */
export function useOkr(): { view: OkrView; all: OkrView; viewer: Viewer;
  d: DemoData; s: DemoState } {
  const { data: d, state: s } = useDemo();
  const all = okrView(d, s);
  const viewer = useMemo(() => viewerOf(d, s), [d, s]);
  const view = useMemo(() => visibleView(all, viewer), [all, viewer]);
  return { view, all, viewer, d, s };
}

/** A task attached to a key result, seeded or made in the demo. */
export interface Initiative {
  id: string;
  krId: string;
  title: string;
  ownerId: string;
  dueDate: string;
  done: boolean;
  made: boolean;
}

export function initiativesOf(view: OkrView, s: DemoState, krId: string)
  : Initiative[] {
  const seeded = view.initiatives.filter((x) => x.krId === krId)
    .map((x): Initiative => ({ id: x.id, krId, title: x.title,
      ownerId: x.ownerId, dueDate: x.dueDate, made: false,
      done: x.done || s.tasksDone.includes(x.id) }));
  const made = s.tasksMade.filter((t) => t.linkedTo?.type === "goal" &&
    t.linkedTo.id === krId).map((t): Initiative => ({ id: t.id, krId,
    title: t.title, ownerId: t.assigneeId, dueDate: t.dueDate,
    made: true, done: isDone(s, t) }));
  return [...made, ...seeded];
}
