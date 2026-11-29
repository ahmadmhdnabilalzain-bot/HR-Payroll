import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { addDaysIso, viewerOf, type Viewer } from "../desk/ctx";
import { formatDate } from "../i18n/format";
import { useToast } from "../ui/Toast";
import type { Paper, Src } from "./model";
import type { LabourKind } from "./state";

/** What a labour page reads: the records, the viewer and the day. */
export function useLabour(): { src: Src; viewer: Viewer; today: string } {
  const { data, state } = useDemo();
  return { src: { d: data, s: state }, viewer: viewerOf(data, state),
    today: data.people.asOf };
}

export interface Act {
  /** Log one step and say so, with an undo that takes it off. */
  log(kind: LabourKind, ref: string,
    data: Readonly<Record<string, string | number>>, said: string): void;
  /** Book renewals as tasks for HR: one task and one step for each
   * paper, one toast, one undo for all of them. */
  book(papers: readonly (Paper & { name: string })[], said: string): void;
}

/**
 * The one way to change anything in labour: a step goes into the log as
 * the signed-in person on the demo's today, and the toast says so with
 * an undo. A booked renewal goes through the shared `task-assign`, so
 * Home's "To do" and "My tasks" show it: labour keeps no task list.
 */
export function useAct(): Act {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = viewerOf(data, state).me;
  const on = data.people.asOf;
  return {
    log: (kind, ref, extra, said) => {
      const seq = state.labour.next;
      dispatch({ type: "labour-log", entry: { kind, ref, by: me, on,
        data: extra } });
      toast.show(said, () => dispatch({ type: "labour-unlog", seq }));
    },
    book: (papers, said) => {
      if (papers.length === 0) return;
      const from = state.labour.next;
      const ids = papers.map((_p, i) =>
        `task-new-${String(state.nextTask + i)}`);
      papers.forEach((p, i) => {
        dispatch({ type: "task-assign", draft: {
          title: `Renew ${p.kind}: ${p.name}`,
          assigneeId: personFor(data, "hr"), assignerId: me,
          dueDate: addDaysIso(on, 7), linkedTo: null, createdBy: me,
          createdOn: on, note: `The ${p.kind.toLowerCase()} on file ` +
            `ends on ${formatDate(p.expiresOn, "en")}. Check it, start ` +
            "the renewal and " +
            "close the task when the renewed paper is on file." } });
        dispatch({ type: "labour-log", entry: { kind: "renewal-book",
          ref: p.id, by: me, on, data: { taskId: ids[i]! } } });
      });
      toast.show(said, () => papers.forEach((_p, i) => {
        dispatch({ type: "labour-unlog", seq: from + i });
        dispatch({ type: "task-unassign", id: ids[i]! });
      }));
    },
  };
}
