import { useMemo, useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { ALL_AREAS } from "../nav/areas";
import { mayOpen } from "../nav/registry";
import { seatOf } from "../nav/seats";
import { useToast } from "../ui/Toast";
import type { Ctx } from "./rules";
import { whyNotManage } from "./rules";
import { buildRun } from "./run";
import type { Schedule } from "./model";
import { useSay } from "./words";

/**
 * What the scheduled-reports screens share: the viewer's context for the
 * rules (rules.ts), and the actions, each of which says what it did in a
 * toast. Every action is one dispatch, and the audit trail line comes
 * from the module's audit writer (audit.ts), never from here.
 */
export function useSched() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const say = useSay();
  const [busy, setBusy] = useState<string | null>(null);
  const me = personFor(data, state.role);
  const ctx: Ctx = useMemo(() => {
    const p = data.people.personas();
    const team = [me, ...data.people.people().filter((x) =>
      x.approverId === me && x.id !== me).map((x) => x.id)];
    const seat = seatOf(state);
    return { role: state.role, readOnly: state.readOnly, me,
      hrId: p.hrId, gmId: p.gmId, team,
      nameOf: (id) => data.people.person(id)?.name.en ?? id,
      mayOpen: (areaId) => {
        const a = ALL_AREAS.find((x) => x.id === areaId);
        return a !== undefined && typeof a.route !== "function" &&
          mayOpen(seat.role, a.route);
      } };
  }, [data, state, me]);
  const today = data.people.asOf;
  const refuse = (s: Schedule): boolean => {
    const why = whyNotManage(ctx, s);
    if (why !== null) toast.show(say(`why.${why.code}`));
    return why !== null;
  };
  const act = {
    pause: (s: Schedule): void => {
      if (refuse(s)) return;
      dispatch({ type: "sched-pause", id: s.id, by: me, on: today });
      toast.show(say("t.paused", { name: s.name }));
    },
    resume: (s: Schedule): void => {
      if (refuse(s)) return;
      dispatch({ type: "sched-resume", id: s.id });
      toast.show(say("t.resumed", { name: s.name }));
    },
    remove: (s: Schedule): void => {
      if (refuse(s)) return;
      dispatch({ type: "sched-delete", id: s.id, by: me, on: today });
      toast.show(say("t.deleted", { name: s.name }));
    },
    run: async (s: Schedule): Promise<void> => {
      if (refuse(s)) return;
      setBusy(s.id);
      try {
        const run = await buildRun(data, state, s);
        dispatch({ type: "sched-run", run });
        toast.show(run.outcome === "queued"
          ? say("t.ran", { name: s.name, rows: run.rows })
          : say("t.failed", { name: s.name, reason: run.reason }));
      } finally {
        setBusy(null);
      }
    },
  };
  return { data, state, dispatch, ctx, me, say, toast, busy, act, today };
}

export type Sched = ReturnType<typeof useSched>;
