import { useCallback, useMemo } from "react";
import type { AuditAddition } from "../../demo/audit-state";
import type { DemoData } from "../../demo/data/types";
import { useDemo, type DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import type { Viewer } from "./access";
import { chainOf } from "./chain";
import { act, intelStore, type Action, type IntelState } from "./state";
import { useStore } from "./store";

export interface Intel {
  d: DemoData;
  s: DemoState;
  is: IntelState;
  viewer: Viewer;
  /** The demo's today, or the day a demo control set. */
  today: string;
  /** The people above a person in the line, nearest first. */
  chain(id: string): string[];
  do(a: Action): void;
  /** One audit line by the person acting. Never used for anonymous
   * actions (a pulse answer, a survey answer, a concern). */
  audit(action: string, label: string, summary: string): void;
}

/** What a people-and-culture screen reads, and how it acts. */
export function useIntel(): Intel {
  const { data: d, state: s, dispatch } = useDemo();
  const is = useStore(intelStore);
  const me = personFor(d, s.role);
  const viewer = useMemo<Viewer>(() => ({ role: s.role,
    grants: s.seatGrants, readOnly: s.readOnly, me }),
  [s.role, s.seatGrants, s.readOnly, me]);
  const today = is.demoDay ?? d.people.asOf;
  const audit = useCallback((action: string, label: string,
    summary: string): void => {
    const entry: AuditAddition = { action, area: "people", actorId: me,
      on: today, subject: { kind: "people-intel", id: action, label },
      summary };
    dispatch({ type: "audit-append", entry });
  }, [dispatch, me, today]);
  return { d, s, is, viewer, today, chain: (id) => chainOf(d, id),
    do: act, audit };
}
