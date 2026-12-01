import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { NotOn } from "../tenant/NotOn";

/**
 * Wraps the work-sites page: while the geofence switch is off (the
 * default), a typed or bookmarked route shows the standard "not on for
 * your company" page, never a blank page or the rules.
 */
export function GeoGate({ children }: { children: ReactNode }) {
  const { state } = useDemo();
  const { t } = useLocale();
  return state.featureOn.geofence ? <>{children}</>
    : <NotOn title={t("geo.title")} />;
}
