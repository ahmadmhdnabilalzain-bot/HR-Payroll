import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { NotOn } from "../tenant/NotOn";
import type { FeatureId } from "./mirror";
import { FEATURE, pick } from "./words";

/**
 * Wraps the screen of a C4 feature: while its switch is off (the
 * default), a typed or bookmarked route shows the standard "not on for
 * your company" page, never a blank page. Nothing entered while the
 * switch was on is removed; it is simply not shown.
 */
export function FeatureGate(p: { id: FeatureId; children: ReactNode }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  return state.featureOn[p.id] ? <>{p.children}</>
    : <NotOn title={pick(FEATURE[p.id].title, lang)} />;
}
