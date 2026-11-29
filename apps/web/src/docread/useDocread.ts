import { useCallback } from "react";
import { sampleFiles, type SampleFile } from "../demo/data/docread-samples";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { canAttach, seesAmounts, type Seat } from "./access";
import { ingest, type Incoming } from "./ingest";
import { DemoDocumentReader, GATE_OFF, readerFor } from "./reader";
import type { Target } from "./types";

const demo = new DemoDocumentReader();
let counter = 0;
const newId = (): string => `dr-${(++counter).toString(36)}` +
  Math.random().toString(36).slice(2, 6);

/** The reader this company may use. Demo companies: the demo reader. */
export const READER = readerFor(GATE_OFF, null, demo);

export function useDocread() {
  const { data, state, dispatch } = useDemo();
  const me = personFor(data, state.role);
  const seat: Seat = { role: state.role, grants: state.seatGrants,
    readOnly: state.readOnly };
  const on = data.payCalendar().asOf;
  const samples: SampleFile[] = sampleFiles(data, me);

  /** Read files and put them on the list; returns where to go. */
  const attach = useCallback(async (items: Incoming[], target: Target,
    subject: string | null): Promise<{ href: string; skipped: string[];
    count: number }> => {
    const r = await ingest(items, READER, { by: me, role: state.role, on,
      target, subject, newId });
    if (r.readings.length > 0) {
      dispatch({ type: "docread-add", readings: r.readings });
    }
    const first = r.readings[0];
    const href = first === undefined ? "#/docread"
      : r.readings.length > 1 && r.bundleId !== null
        ? `#/docread/bundle/${encodeURIComponent(r.bundleId)}`
        : `#/docread/r/${encodeURIComponent(first.id)}`;
    return { href, count: r.readings.length,
      skipped: r.skipped.map((x) => `${x.name.split("/").pop()}: ${x.why}`) };
  }, [dispatch, me, on, state.role]);

  return { me, seat, samples, attach, state, data, dispatch, on,
    canSee: seesAmounts(state), may: (t: Target) => canAttach(seat, t) };
}
