import { useLocale } from "../../i18n/LocaleProvider";
import { useDemo } from "../../demo/state";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { RowChevron, RowLink } from "../../ui/RowLink";
import {
  Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import { GraduationCap, ShieldCheck } from "../../ui/kit/icons";
import { isOffice, useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, useDo } from "../ui";
import s from "../desk.module.css";
import r from "./safety.module.css";
import { confirmationsDoc } from "./doc";
import { countWords, IDEA, progressOf, type Progress } from "./model";

/**
 * `#/desk/safety`: short trainings the company wrote, one or two
 * minutes each. A person reads one and taps to confirm. HR and the
 * General manager see counts by department and who has not confirmed;
 * a line manager sees a team count only for a team of five or more.
 * English only: a translation needs a native review before it is used.
 */
export function Safety(p: { rest: string[] }) {
  const { t } = useLocale();
  const c = useDeskLite();
  const { state } = useDemo();
  const all = progressOf(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? all
    : all.filter((x) => x.training.id === id);
  const counts = isOffice(c.viewer) || c.viewer.role === "manager";
  const mineDone = all.filter((x) => x.mine !== null).length;
  return (
    <Page id="safety" title={t("swDesk.safetyTitle")}
      state={mineDone >= all.length ? { word: t("swW2F.safetyAll"),
        tone: "success" } : { word: t("swW2F.safetyToRead",
        { count: String(all.length - mineDone) }), tone: "warning" }}
      lede={t("swDesk.safetyLede")}
      {...(id === undefined ? {} : { back: { label: t("swDesk.safetyBack"),
        href: hrefOf("desk", "safety") } })}
      actions={isOffice(c.viewer) ? <DownloadDoc
        filename="safety-confirmations"
        doc={() => confirmationsDoc(all, c.asOf)} /> : undefined}>
      <div className={r.stats}>
        <StatTile flat icon={GraduationCap}
          label={t("swDesk.safetyStatTrainings")} value={all.length}
          informational={false} />
        <StatTile flat icon={ShieldCheck}
          label={t("swDesk.safetyStatMine")}
          value={t("swDesk.safetyOf", { n: String(mineDone),
            total: String(all.length) })} informational={false} />
      </div>
      <ul className={r.list} aria-label={t("swDesk.safetyStatTrainings")}>
        {shown.map((x) => <Training key={x.training.id} x={x}
          counts={counts} whole={id !== undefined} />)}
      </ul>
      <Basis>{t("swDesk.safetyBasis")}</Basis>
    </Page>
  );
}

function Training(p: { x: Progress; counts: boolean; whole: boolean }) {
  const { x } = p;
  const { t } = useLocale();
  const c = useDeskLite();
  const act = useDo();
  const it = c.viewer.role === "it";
  const title = it ? x.training.title : (
    <a href={itemHref("desk", deskItemId("safety", x.training.id))}>
      {x.training.title}</a>);
  return (
    <Card as="li" container>
      <SectionHeader level={2} title={title} action={x.mine === null
        ? <StatusChip tone="attention">{t("swDesk.safetyNotRead")}
        </StatusChip>
        : <StatusChip tone="positive">{t("swDesk.safetyConfirmedOn",
          { day: formatDate(x.mine.on, "en") })}</StatusChip>} />
      <p className={s.meta}>{t("swDesk.safetyMinutes",
        { n: String(x.training.minutes) })}</p>
      <ol className={r.points} aria-label={t("swDesk.safetyText")}>
        {x.training.points.map((t) => <li key={t}>{t}</li>)}
      </ol>
      {x.mine === null && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.log({ idea: IDEA, kind: "safety-confirm",
              ref: x.training.id }, t("swDesk.safetyToast"))}>
            {t("swDesk.safetyReadBtn")}</button>
        </div>)}
      {p.counts && (
        <p className={s.meta}>{t("swDesk.safetyConfirmedLine", { counts:
          countWords(x.confirmed, x.total, x.masked) })}</p>)}
      {p.whole && x.byDept.length > 0 && (
        <div className={s.tableWrap}>
          <table className={`${s.table} ${r.rows}`}>
            <thead><tr><th>{t("swDesk.safetyColDept")}</th>
              <th>{t("swDesk.safetyColConfirmed")}</th></tr></thead>
            <tbody>
              {x.byDept.map((d) => (
                <tr key={d.department}><td>{d.department}</td>
                  <td>{countWords(d.confirmed, d.total, false)}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
      {p.whole && x.missing.length > 0 && (
        <p className={s.meta}>{t("swDesk.safetyMissing",
          { names: x.missing.join(", ") })}</p>)}
      {!p.whole && !it && (
        <RowLink href={itemHref("desk", deskItemId("safety",
          x.training.id))} className={s.meta}>
          {t("swDesk.safetyOpen")}<RowChevron /></RowLink>)}
    </Card>
  );
}
