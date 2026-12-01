import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { NotOn } from "../tenant/NotOn";
import type { FeatureId } from "./mirror";
import { FEATURE, pick } from "./words";

/**
 * Wraps the screen of an optional feature: while its switch is off (the
 * default), a typed or bookmarked route shows the standard "not on for
 * your company" page, never a blank page or the data. Nothing entered
 * while the switch was on is removed; it is simply not shown. The feature
 * is given as `id` (the C4 and B8 screens) or as `feature` (the B3 screens).
 */
type GateProps = { children: ReactNode } &
  ({ id: FeatureId } | { feature: FeatureId });

export function FeatureGate(p: GateProps) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const id = "feature" in p ? p.feature : p.id;
  return state.featureOn[id] ? <>{p.children}</>
    : <NotOn title={pick(FEATURE[id].title, lang)} />;
}
