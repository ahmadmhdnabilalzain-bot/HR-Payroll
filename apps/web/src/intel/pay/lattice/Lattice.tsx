import {
  LATTICE_NO_PAY,
  latticeOf,
  type Lattice as LatticeData,
} from "../data";
import { useState } from "react";
import { useLocale } from "../../../i18n/LocaleProvider";
import type { T } from "../../../i18n/t";
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Money } from "../../../ui/Money";
import { Card, SectionHeader, StatTile } from "../../../ui/kit";
import { Empty, PageHead } from "../../../ui/templates";
import { Basis, Chip, Guard, useDay } from "../parts";
import { useIp } from "../store";
import { PlanLink } from "../../../talentx/devplan/Link";
import s from "../ip.module.css";

/**
 * `#/intel-pay/lattice`: for each person, the next two grades, what the
 * company's own roles there ask for, and an estimate of the gratuity
 * from the engine only. The employee sees their own; a manager sees the
 * team's lattice with no pay in it; HR and the General manager see all.
 * It is a map of roles, not a plan: a promotion is never promised.
 */
export function LatticePage() {
  return <Guard page="lattice"><Body /></Guard>;
}

function Body() {
  const ip = useIp();
  const { t } = useLocale();
  const { c, viewer } = ip;
  const office = viewer.role === "hr" || viewer.role === "gm";
  const manager = viewer.role === "manager";
  const team = c.employees.filter((e) => e.leavingDate === null &&
    (office || (manager && ip.data.people.person(e.id)?.approverId ===
      viewer.me && e.id !== viewer.me)));
  const [pick, setPick] = useState(team[0]?.id ?? "");
  const id = office || manager ? pick : viewer.me;
  const l = id === "" ? null : latticeOf(c, id, office);
  const money = office || id === viewer.me;
  return (
    <section className={s.page} aria-labelledby="ip-lat">
      <PageHead id="ip-lat" title={t("swIntelPay.pageLattice")}
        state={l === null ? { word: t("swW2E.latNobody") }
          : { word: t("swW2E.latStateNow", { code: l.current.code }) }}
        lede={t(office ? "swIntelPay.latLedeOffice" : manager
          ? "swIntelPay.latLedeManager" : "swIntelPay.latLedeSelf")}
        actions={l === null ? null : <DownloadDoc filename="career-lattice"
          doc={() => latticeDoc(t, l, ip.name(l.employeeId),
            money)} />} />
      {office || manager ? (
        <div className={s.field}>
          <label htmlFor="ip-lat-who">{t(manager ? "swIntelPay.latTeamMember"
            : "swIntelPay.latPerson")}</label>
          <select id="ip-lat-who" className={s.select} value={pick}
            onChange={(e) => setPick(e.target.value)}>
            {team.map((e) => <option key={e.id} value={e.id}>{e.fullName}
            </option>)}
          </select>
        </div>) : null}
      {id === "" ? null : <PlanLink personId={id} />}
      {l === null ? <Empty compact title={t("swW2E.latEmptyTitle")}
        why={t("swW2E.latEmptyWhy")} />
        : <View l={l} money={money} />}
      {money ? null : <p className={s.note}>{LATTICE_NO_PAY}</p>}
      <Basis>{t("swIntelPay.latBasis")}</Basis>
    </section>
  );
}

function View(p: { l: LatticeData; money: boolean }) {
  const day = useDay();
  const { t } = useLocale();
  const { l } = p;
  return (
    <>
      <ul className={s.strip}>
        <li>
          <StatTile label={t("swIntelPay.latNow", { level:
            l.current.levelName })} value={l.current.code} />
        </li>
        {l.next.map((n, i) => (
          <li key={n.step.code}>
            <StatTile value={n.step.code} label={t(i === 0
              ? n.step.newLevel ? "swIntelPay.latNextNew"
                : "swIntelPay.latNextSame"
              : n.step.newLevel ? "swIntelPay.latAfterNew"
                : "swIntelPay.latAfterSame",
            { level: n.step.levelName })} />
          </li>))}
      </ul>
      {l.next.length === 0 ? <p className={s.note}>
        {t("swIntelPay.latTop")}</p> : null}
      <ul className={s.cards}>
        {l.next.map((n) => (
          // Information only: a map of roles, not a plan.
          <Card as="li" variant="flat" pad="md" key={n.step.code}
            informational>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>
                {t("swIntelPay.latGrade", { code: n.step.code })}</h2>
              {n.basicFloor === null ? null : (
                <Chip>{t("swIntelPay.latBandStarts")} <Money
                  value={n.basicFloor}
                  size="sm" /></Chip>)}
            </div>
            {!n.step.newLevel ? <p className={s.muted}>
              {t("swIntelPay.latSameLevel")}</p>
              : n.roles.length === 0 ? <Empty compact
                title={t("swIntelPay.latNoRole")} /> : (
              <>
                <p className={s.muted}>{t("swIntelPay.latRoles", {
                  titles: n.roles.map((r) => r.title).join(", ") })}</p>
                <h3 className={s.cardTitle}>
                  {t("swIntelPay.latNewAsks")}</h3>
                <ul className={s.list}>
                  {n.newAsks.map((ask) => <li key={ask} className={s.item}>
                    {ask}</li>)}
                </ul>
                <h3 className={s.cardTitle}>
                  {t("swIntelPay.latCompetencies")}</h3>
                <ul className={s.list}>
                  {n.newCompetencies.map((k) => (
                    <li key={k.title} className={s.item}>
                      <span>{k.title}</span>
                      <span className={s.muted}>{k.asks}</span></li>))}
                </ul>
              </>)}
          </Card>))}
      </ul>
      {!p.money ? null : (
        <Card as="section" labelledBy="ip-lat-g">
          <SectionHeader level={2} id="ip-lat-g"
            title={t("swIntelPay.latEosTitle")} />
<p className={s.muted}>{t("swIntelPay.latEosLede")}</p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">
                {t("swIntelPay.latEstimate")}</caption>
              <thead><tr>
                <th scope="col">{t("swIntelPay.latColAfter")}</th>
                <th scope="col">{t("swIntelPay.latColOn")}</th>
                <th scope="col" className={s.num}>
                  {t("swIntelPay.latColCurrent")}</th>
                {l.projections.some((x) => x.atNextBasic !== null) ? (
                  <th scope="col" className={s.num}>
                    {t("swIntelPay.latColNext")}</th>) : null}
                <th scope="col">{t("swIntelPay.latColNote")}</th></tr></thead>
              <tbody>
                {l.projections.map((x) => (
                  <tr key={x.years}>
                    <td>{t("swIntelPay.latYears", { count: x.years })}</td>
                    <td>{day(x.date)}</td>
                    <td className={s.num}>{x.atCurrentBasic === null
                      ? t("swIntelPay.latNotApplicable") : <Money
                        value={x.atCurrentBasic}
                        size="sm" />}</td>
                    {l.projections.some((y) => y.atNextBasic !== null) ? (
                      <td className={s.num}>{x.atNextBasic === null
                        ? t("swIntelPay.latNone") : <Money value={x.atNextBasic}
                          size="sm" />}</td>)
                      : null}
                    <td>{x.note}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          <ul className={s.list}>
            {l.assumptions.map((a) => <li key={a} className={s.muted}>{a}
            </li>)}
          </ul>
        </Card>)}
    </>
  );
}

function latticeDoc(t: T, l: LatticeData, name: string,
  money: boolean): PdfDoc {
  return { kind: "report", title: t("swIntelPay.pageLattice"),
    subtitle: name,
    sections: [
      { heading: t("swIntelPay.latGrades"), table: {
        columns: [t("swIntelPay.latColStep"), t("swIntelPay.latColLevel"),
          t("swIntelPay.latColAsks")],
        rows: [[t("swIntelPay.latCodeNow", { code: l.current.code }),
          l.current.levelName, "-"],
          ...l.next.map((n) => [n.step.code, n.step.levelName,
            n.newAsks.join("; ") || t("swIntelPay.latNoAsks")])] } },
      ...(!money ? [] : [{ heading: t("swIntelPay.latEosTitle"),
        table: { columns: [t("swIntelPay.latColAfter"),
          t("swIntelPay.latColOn"), t("swIntelPay.latColCurrent")],
          rows: l.projections.map((x) => [
            t("swIntelPay.latYears", { count: x.years }),
            x.date, x.atCurrentBasic === null ? x.note
              : { fils: x.atCurrentBasic }]) } },
      { heading: t("swIntelPay.basis"), paragraphs: l.assumptions }])] };
}
