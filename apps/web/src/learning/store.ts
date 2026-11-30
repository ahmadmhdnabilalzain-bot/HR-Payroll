import { useMemo } from "react";
import type { DemoData } from "../demo/data/types";
import { useDemo, type DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import type { Viewer } from "./access";
import { buildView, type LearnView } from "./model";
import type { LearnEvent } from "./state";

/**
 * The learning picture for the signed-in person. `learnView` is the
 * whole company; `scopeOf` is the people this viewer may see (the
 * company, the team, or only themselves). A screen that counts over
 * the scope cannot show more than it should.
 */
const memo = new WeakMap<readonly LearnEvent[],
  { people: unknown; view: LearnView }>();

/** The picture, remembered while the people and the log are the same. */
export function learnView(d: DemoData, s: DemoState): LearnView {
  const hit = memo.get(s.learnLog);
  if (hit !== undefined && hit.people === d.people) return hit.view;
  const view = buildView({ people: d.people.people(),
    records: d.talent.records(), log: s.learnLog,
    asOf: d.people.asOf, hrId: d.people.personas().hrId });
  memo.set(s.learnLog, { people: d.people, view });
  return view;
}

export function viewerOf(d: DemoData, s: DemoState): Viewer {
  const me = s.meId ?? personFor(d, s.role);
  return { role: s.role, me, readOnly: s.readOnly,
    team: new Set(d.people.people().filter((p) => p.approverId === me)
      .map((p) => p.id)) };
}

/** The people whose learning the viewer counts: everyone (HR, the
 * General manager), the team (a manager), or the person alone. */
export function scopeOf(v: Viewer, view: LearnView): ReadonlySet<string> {
  const staff = view.people.map((p) => p.id);
  if (v.role === "hr" || v.role === "gm") return new Set(staff);
  if (v.role === "manager") return new Set(staff.filter((id) =>
    v.team.has(id)));
  return new Set(staff.filter((id) => id === v.me));
}

export interface Learning {
  view: LearnView;
  viewer: Viewer;
  /** The scope above. */
  ids: ReadonlySet<string>;
  d: DemoData;
  s: DemoState;
}

export function useLearning(): Learning {
  const { data: d, state: s } = useDemo();
  const view = learnView(d, s);
  return useMemo(() => {
    const viewer = viewerOf(d, s);
    return { view, viewer, ids: scopeOf(viewer, view), d, s };
  }, [d, s, view]);
}
