import { addDays } from "@payroll/engine";
import { useMemo } from "react";
import type { FleetDraft } from "../demo/fleet-state";
import { nextTaskId } from "../demo/tasks-state";
import { useDemo, type Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useToast } from "../ui/Toast";
import { world, type FineView, type World } from "./model";

/** The world as the demo's state makes it (replayed once per change). */
export function useWorld(): World {
  const { data, state } = useDemo();
  return useMemo(() => world(data, state), [data, state]);
}

/** A Draft without who and when: the hook fills them in. */
type Body<T> = T extends FleetDraft ? Omit<T, "by" | "role" | "on"> : never;

/**
 * Every fleet step the screens take: one log entry with the actor, the
 * role and the demo's day, a toast and an undo. The rules are NOT here:
 * model.ts skips an entry that breaks one, so a button that is shown by
 * mistake still changes nothing.
 */
export function useFleetActions() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const asOf = data.people.asOf;
  /** One minute per log entry from 09:00, so moments only move on. */
  const clock = (extra = 0): string => {
    const m = 9 * 60 + state.nextFleet + extra;
    return `${asOf}T${String(Math.floor(m / 60)).padStart(2, "0")}:${
      String(m % 60).padStart(2, "0")}`;
  };
  const log = (event: Body<FleetDraft>, said: string): void => {
    const seq = state.nextFleet;
    dispatch({ type: "fleet-log", event: { ...event, by: me,
      role: state.role as Role, on: asOf } as FleetDraft });
    toast.show(said, () => dispatch({ type: "fleet-unlog", seq }));
  };
  /** A dispute also gives HR a task (the shared task list). */
  const dispute = (f: FineView, note: string): void => {
    const seq = state.nextFleet;
    const taskId = nextTaskId(state);
    dispatch({ type: "task-assign", draft: { title:
      `Dispute traffic fine ${f.fine.number}`,
    assigneeId: data.papers.queueOwnerId, assignerId: me,
    dueDate: addDays(asOf, 7), linkedTo: f.driverId === null ? null
      : { type: "person", id: f.driverId }, createdBy: me,
    createdOn: asOf, note } });
    dispatch({ type: "fleet-log", event: { kind: "dispute", fineId: f.id,
      note, taskId, by: me, role: state.role as Role, on: asOf } });
    toast.show("Dispute sent. HR has a task.", () => {
      dispatch({ type: "fleet-unlog", seq });
      dispatch({ type: "task-unassign", id: taskId });
    });
  };
  const unlog = (seq: number): void => dispatch({ type: "fleet-unlog",
    seq });
  return { me, asOf, clock, log, unlog, dispute, state, data };
}
