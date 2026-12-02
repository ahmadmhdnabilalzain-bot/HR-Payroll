import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { CasePage } from "./CasePage";
import { WarningsList } from "./List";
import { PersonWarnings } from "./Person";
import { WarningSettings } from "./Settings";
import { SickList, SickRaise } from "./SickRaise";
import { SuggestPage } from "./Suggest";
import s from "./warnings.module.css";

/**
 * `#/warnings`: warnings from attendance.
 *
 *   #/warnings                  HR's list: suggestions and cases
 *   #/warnings/settings         this client's rules, ladder, wording
 *   #/warnings/suggest/<id>     one suggestion (`<person>:<rule>`)
 *   #/warnings/sick             sick absences: raise an ER case
 *   #/warnings/sick/<key>       raise a case on one sick absence
 *   #/warnings/person/<id>      the history on a person's file
 *   #/warnings/<case id>        one case
 *
 * The IT role reaches none of them. A person who opens the bare route
 * is taken to their own history.
 */
export function WarningsView(p: ViewProps) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const [page, id] = p.rest;
  if (state.role === "it") {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("warnings.title")} />
        <Card informational pad="md">
          <p className={s.notice} role="status">{t("warnings.outside")}</p>
        </Card>
        <PageFoot />
      </section>
    );
  }
  const hr = state.role === "hr" || state.role === "gm";
  if (page === undefined) {
    return hr ? <WarningsList /> : <PersonWarnings key="own"
      employeeId={personFor(data, state.role)} />;
  }
  if (page === "settings") return <WarningSettings />;
  if (page === "suggest" && id !== undefined) {
    return <SuggestPage key={id} id={id} />;
  }
  if (page === "sick") {
    return id === undefined ? <SickList /> : <SickRaise key={id}
      source={id} />;
  }
  if (page === "person" && id !== undefined) {
    return <PersonWarnings key={id} employeeId={id} />;
  }
  return <CasePage key={page} id={page} />;
}
