import type { ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { NotOn } from "../tenant/NotOn";
import { hireplusOn } from "./mirror";
import type { HirePlusId } from "./mirror";
import { FEATURE, pick } from "./words";
import { useDemo } from "../demo/state";

/**
 * Wraps the screen of a hiring extra: while its switch is off (the
 * default), a typed or bookmarked route shows the standard "not on for
 * your company" page, never a blank page. Data kept while the switch was
 * on stays in the store and is not shown.
 */
export function HirePlusGate(p: { id: HirePlusId; children: ReactNode }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const on = state.hireOn[p.id] && hireplusOn(p.id);
  return on ? <>{p.children}</> : <NotOn title={pick(FEATURE[p.id].title,
    lang)} />;
}
