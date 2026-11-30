import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { chainOf, viewerOf as apprViewer } from "../people/appraisal/access";
import type { Viewer } from "./access";
import type { Source } from "./view";

/** What view.ts needs, from the demo's data and state. */
export function sourceFor(d: DemoData, s: DemoState): Source {
  return { log: s.r360Log, asOf: d.people.asOf,
    managerOf: (id) => chainOf(d, id)[0] ?? null };
}

/** The signed-in person as the access rules see them. */
export function viewerFor(d: DemoData, s: DemoState): Viewer {
  const v = apprViewer(d, s.role);
  return { role: s.role, me: v.personId, readOnly: s.readOnly,
    chainOf: (id) => chainOf(d, id) };
}
