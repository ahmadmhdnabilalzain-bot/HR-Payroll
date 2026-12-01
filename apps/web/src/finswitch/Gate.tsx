import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { NotOn } from "../tenant/NotOn";
import type { FinFeature } from "./mirror";
import { FEATURE, pick } from "./words";

/**
 * Wraps the screen of a finance feature: while its switch is off (the
 * default), a typed or bookmarked route shows the standard "not on for
 * your company" page, never a blank page. Data kept while the switch
 * was on stays in the store and is not shown.
 */
export function FinGate(p: { feature: FinFeature; children: ReactNode }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  return state.finOn[p.feature] ? <>{p.children}</> : (
    <NotOn title={pick(FEATURE[p.feature].title, lang)} />
  );
}
