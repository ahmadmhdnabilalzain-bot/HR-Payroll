import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { makeTx, type Tx } from "./strings";

/** What every page of the module reads: the store, the language, the
 * demo's day and who is acting. */
export function useTemp() {
  const demo = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const tx: Tx = useMemo(() => makeTx(lang), [lang]);
  const on = demo.data.people.asOf;
  const by = demo.state.meId ?? personFor(demo.data, demo.state.role);
  const nameOfSite = (id: string): string => {
    const b = demo.data.shifts.branches.find((x) => x.id === id);
    return b === undefined ? id : b.name;
  };
  return { ...demo, lang, tx, on, by, say: (k: Parameters<Tx>[0]):
    void => toast.show(tx(k)), nameOfSite };
}
