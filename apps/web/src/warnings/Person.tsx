import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, StatusChip } from "../ui/kit";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { TONE } from "./CasePage";
import { KIT_TONE } from "./chip";
import { rungWord, ruleWord } from "./letter";
import { groundKey } from "./SickRaise";
import { sickT } from "./sickWords";
import { STATUS_KEY, visibleCases } from "./model";
import s from "./warnings.module.css";

/** `#/warnings/person/<id>`: the warning history on a person's file.
 * HR and the General manager read anyone's; a person reads their own
 * (never a declined case). Nobody else reads it, and the IT role none. */
export function PersonWarnings(p: { employeeId: string }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const person = data.people.person(p.employeeId);
  const me = personFor(data, state.role);
  const hrView = state.role === "hr" || state.role === "gm";
  const back = hrView ? { label: t("warnings.title"),
    href: hrefOf("warnings") }
    : { label: t("home.crumbHome"), href: "#/" };
  const may = person !== null && state.role !== "it" &&
    (hrView || me === p.employeeId);
  if (!may) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("warnings.myTitle")} />
        <Card informational pad="md">
          <p className={s.notice} role="status">{t("warnings.outside")}</p>
        </Card>
        <p className={s.muted}>{t("shell.outsideHelp")}</p>
        <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
          {t("shell.outsideBack")}</a></p>
        <PageFoot />
      </section>
    );
  }
  const rows = visibleCases(data, state).filter((k) =>
    k.employeeId === p.employeeId);
  const title = me === p.employeeId ? t("warnings.myTitle")
    : t("warnings.personTitle", { name: person.name[lang] });
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="wp-h">
      <PageHead id="wp-h" title={title} lede={t("warnings.personLede")}
        back={back} />
      {rows.length === 0 ? (
        <div data-testid="warn-person-none">
          <Empty compact title={t("warnings.personNone")} /></div>
      ) : (
        <Card container pad="none">
        <ul className={s.cardList} data-testid="warn-person-list">
          {rows.map((k) => (
            <li key={k.id} className={s.cardRow}>
              <a href={hrefOf("warnings", k.id)}>{k.reference}</a>
              <span className={s.lineEnd}>
                {`${k.sick === undefined
                  ? `${rungWord(k.rung, lang)} · ${ruleWord(k.ruleId, lang)}`
                  : sickT(lang)("listLine", { ground: sickT(lang)(
                    groundKey(k.sick.ground)) })} · ${
                  formatDate(k.bookedOn, lang)}`}</span>
              <StatusChip tone={KIT_TONE[TONE[k.status]]}>
                {t(STATUS_KEY[k.status])}</StatusChip>
            </li>))}
        </ul>
        </Card>)}
      {hrView && <p className={s.muted}>
        <a href={hrefOf("absence", "person", p.employeeId)}>
          {t("warnings.openAbsence")}</a></p>}
      <PageFoot />
    </section>
  );
}
