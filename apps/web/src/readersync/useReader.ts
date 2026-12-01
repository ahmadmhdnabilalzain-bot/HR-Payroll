import { DEMO_READER_NAME } from "@payroll/time-client/devices";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import {
  demoDevice,
  mayAct,
  planRetry,
  planRun,
  type Planned,
} from "./model";
import type { ReaderRunRec } from "./state";

/**
 * The reader sync actions as the screens use them. A run is computed
 * here (pure, from the demo's date and the story) and sent as one
 * `rs-run`; punches no one matches go to the devices match page as one
 * device import from the Demo reader. Each dispatch is audited.
 */
export function useReader() {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const act = mayAct(state.role) && !state.readOnly;
  const send = (p: Planned): void => {
    const id = `rs-${state.readerRuns.length + 1}`;
    dispatch(p.run);
    if (p.unmatched.length > 0) {
      dispatch({ type: "dev-import", punches: p.unmatched, duplicates: 0,
        source: DEMO_READER_NAME });
    }
    const r = p.run.run;
    toast.show(r.status === "failed" ? t("readersync.ranFailed", { id })
      : t("readersync.ranOk", { id, booked: r.matched,
        match: r.unmatched, dup: r.duplicates, err: r.errors.length }));
  };
  return {
    act,
    switchTo: (on: boolean): void => {
      dispatch({ type: "rs-switch", on, by: personFor(data, state.role),
        role: state.role });
      toast.show(t(on ? "readersync.switchedOn" : "readersync.switchedOff"));
    },
    register: (): void => {
      dispatch({ type: "dev-add", device: demoDevice(data.people.asOf) });
      toast.show(t("readersync.registered"));
    },
    run: (): void => send(planRun(data, state)),
    retry: (r: ReaderRunRec): void => send(planRetry(data, state, r)),
  };
}
