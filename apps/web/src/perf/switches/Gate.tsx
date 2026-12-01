import type { ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { NotOn } from "../../tenant/NotOn";
import type { PerfId } from "./mirror";
import { FEATURE, pick } from "./words";

/**
 * Wraps the first screen of a performance extra. While its switch is off
 * (the default), a typed or bookmarked route shows the standard "not on
 * for your company" page with a heading, never a blank page. Data kept
 * while the switch was on stays in the store and is not shown.
 */
export function PerfGate(p: { id: PerfId; children: ReactNode }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  return state.perfOn[p.id] ? <>{p.children}</> :
    <NotOn title={pick(FEATURE[p.id].title, lang)} />;
}
