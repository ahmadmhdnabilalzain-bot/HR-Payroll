import type { Fils } from "@payroll/engine";
import { fromWireMoney } from "../api/contract";
import { useDemo } from "../demo/state";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { candViews, isClosed } from "../recruiting/log";
import { reqViews, type ReqView } from "../recruiting/reqs";
import { personFor } from "../demo/time-off";
import { useToast } from "../ui/Toast";
import type { CandidateRow } from "./log";
import type { JbOp } from "./state";

/** The open positions the boards can be posted for. */
export const openPositions = (d: DemoData, s: DemoState): ReqView[] =>
  reqViews(d, s).filter((r) => r.status === "open");

/** Pipeline candidates, for the report: where each one came from. */
export function candidateRows(d: DemoData, s: DemoState): CandidateRow[] {
  return candViews(d, s).map((c) => ({ requisitionId: c.requisitionId,
    source: c.source, closed: isClosed(c) }));
}

/** An amount typed in dirhams (up to two decimals) as whole fils. The
 * wire parser of the contract does the conversion; this only pads the
 * typed text to two decimals first. */
export function costFromInput(text: string): Fils | null {
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (m === null) return null;
  return fromWireMoney(`${m[1]}.${(m[2] ?? "").padEnd(2, "0")}`);
}

/** Fill {name} placeholders in a line. */
export const fill = (text: string, vars: Record<string, string | number>)
  : string => text.replace(/\{(\w+)\}/g, (_, k: string) =>
    String(vars[k] ?? `{${k}}`));

/** The one way these screens write: the viewer's role and the demo's
 * date, one step at a time, with a toast when the step says so. */
export function useJb() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const send = (op: JbOp, say?: string): void => {
    dispatch({ type: "jobboards", op, by: personFor(data, state.role),
      role: state.role, on: data.hiring.asOf });
    if (say !== undefined) toast.show(say);
  };
  return { data, state, send, toast, lang };
}
