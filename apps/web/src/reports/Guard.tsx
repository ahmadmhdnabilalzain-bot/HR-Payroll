import { useGranted } from "../nav/useGranted";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import s from "./Reports.module.css";

/**
 * These reports name people and pay: HR and the General manager only.
 * A deep link from another role lands here, not on the figures.
 */
export function Guard(p: { children: ReactNode; gmOnly?: boolean;
  itOk?: boolean;
  /** A page the support route map opens, and that holds no pay for a
   * support seat (reports/screens/Audit.tsx). Nothing else opens to it. */
  supportOk?: boolean }) {
  const { state } = useDemo();
  const { t } = useLocale();
  const granted = useGranted();
  const support = state.supportId !== null && p.supportOk === true;
  const allowed = granted || support || state.role === "gm" ||
    (state.role === "hr" && p.gmOnly !== true) ||
    (state.role === "it" && p.itOk === true);
  if (allowed) return <>{p.children}</>;
  return (
    <div className={tp.page}>
      <PageHead title={t("swReports.guardTitle")} />
      <p className={s.sub}>
        {p.gmOnly === true ? t("swReports.guardGmOnly")
          : t("swReports.guardHrGm")}
        {" "}<a href={hrefOf("home")}>{t("swReports.guardBackHome")}</a>
      </p>
    </div>
  );
}
