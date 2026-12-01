import type { ReactNode } from "react";
import { useOptionalDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { NotOn } from "../tenant/NotOn";
import { switchedFrom } from "./state";
import type { SwitchedId } from "./mirror";

/** The page name each switched feature shows on its "not on" page. */
export const SWITCHED_TITLE: Record<SwitchedId,
  { en: string; ar: string }> = {
  "directory-sync": { en: "Directory sync", ar: "مزامنة الدليل" },
  "notice-channels": { en: "Chat and messaging notices",
    ar: "إشعارات الدردشة والرسائل" },
  "esign-provider": { en: "Signature providers", ar: "مزودو التوقيع" },
};

/**
 * Wraps a page of a switched feature. While its switch is off (the
 * default), a typed or bookmarked route shows the standard "not on for
 * your company" page, never the page itself. The switch is read from
 * the store at render, so a change shows at once. With no store, off.
 */
export function SwitchedGate(p: { feature: SwitchedId;
  children: ReactNode }) {
  const demo = useOptionalDemo();
  const { lang } = useLocale();
  const on = demo !== null && switchedFrom(demo.state)[p.feature];
  const name = SWITCHED_TITLE[p.feature];
  return on ? <>{p.children}</> :
    <NotOn title={lang === "ar" ? name.ar : name.en} />;
}
