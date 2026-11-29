import { buildDemoCompany, type DemoCompany } from "@payroll/demo-data";
import { useCallback, useMemo } from "react";
import type { DemoData } from "../../demo/data/types";
import type { IpDraftEvent, IpEvent, IpStep } from "../../demo/intel-pay-state";
import { useDemo, type DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useToast } from "../../ui/Toast";
import { viewerOf, type IpViewer } from "./access";
import { settingsOf, type IpSettings } from "./settings";

let company: DemoCompany | null = null;

/** The demo company the engine figures are worked out from (once). */
export function ipCompany(): DemoCompany {
  company ??= buildDemoCompany();
  return company;
}

export interface IpApi {
  c: DemoCompany;
  data: DemoData;
  state: DemoState;
  viewer: IpViewer;
  settings: IpSettings;
  log: readonly IpEvent[];
  /** The demo's today. */
  today: string;
  name(id: string): string;
  /** Log one step, say so, and give the toast an undo. */
  step(event: IpStep, said: string): number;
  undo(seq: number): void;
}

/** What every page reads: the data, the viewer, settings and the log. */
export function useIp(): IpApi {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const c = ipCompany();
  const me = personFor(data, state.role);
  const viewer = useMemo(() => viewerOf(state, me),
    [state, me]);
  const settings = useMemo(() => settingsOf(state.ipLog), [state.ipLog]);
  const today = data.payCalendar().asOf;
  const name = useCallback((id: string): string =>
    data.people.person(id)?.name.en ?? id, [data]);
  const undo = useCallback((seq: number): void => {
    // A step that made a task takes the task back with it.
    const e = state.ipLog.find((x) => x.seq === seq);
    if (e !== undefined && (e.kind === "finding-task" ||
      e.kind === "dep-renewal")) {
      dispatch({ type: "task-unassign", id: e.taskId });
    }
    dispatch({ type: "ip-unlog", seq });
  }, [dispatch, state.ipLog]);
  const step = useCallback((event: IpStep,
    said: string): number => {
    const seq = state.nextIp;
    dispatch({ type: "ip-log", event: { ...event, by: me,
      on: today } as IpDraftEvent });
    toast.show(said, () => undo(seq));
    return seq;
  }, [dispatch, me, state.nextIp, toast, today, undo]);
  return { c, data, state, viewer, settings, log: state.ipLog, today, name,
    step, undo };
}

/** The logged events of one kind, newest last, typed. */
export function ofKind<K extends IpEvent["kind"]>(log: readonly IpEvent[],
  kind: K): Extract<IpEvent, { kind: K }>[] {
  return log.filter((e): e is Extract<IpEvent, { kind: K }> =>
    e.kind === kind);
}
