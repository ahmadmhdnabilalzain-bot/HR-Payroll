import type { ReactNode } from "react";
import { NotOn } from "../tenant/NotOn";
import { type B3Feature, b3On } from "./mirror";
import { featureTitle, useB3Words } from "./words";

/**
 * Wraps a B3 screen: while its switch is off (the default), a typed or
 * bookmarked route shows the standard "not on for your company" page,
 * never a blank page or the data.
 */
export function B3Gate(p: { feature: B3Feature; children: ReactNode }) {
  const w = useB3Words();
  return b3On(p.feature) ? <>{p.children}</>
    : <NotOn title={featureTitle(p.feature, w)} />;
}
