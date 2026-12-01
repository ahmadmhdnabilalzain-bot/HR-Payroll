import type { ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { NotOn } from "../tenant/NotOn";
import { featureOn, type FeatureId } from "./mirror";
import { FEATURE, pick } from "./words";

/**
 * Wraps a screen of an optional feature: while its switch is off (the
 * default), a typed or bookmarked route shows the standard "not on for
 * your company" page, never a blank page or the data.
 */
export function FeatureGate(p: { feature: FeatureId; children: ReactNode }) {
  const { lang } = useLocale();
  return featureOn(p.feature) ? <>{p.children}</>
    : <NotOn title={pick(FEATURE[p.feature].title, lang)} />;
}
