import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { commutingEmissions, headCounts, payParity } from "./data";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { canEsg } from "./access";
import { esgDoc } from "./docs";
import { css as s, Mark, NotAvailable, Notice, Strip } from "./parts";
import { esgPeople } from "./source";
import { useIntel, type Intel } from "./useIntel";

/**
 * `#/intel/esg`: a workforce report for the company's own sustainability
 * reporting. The method is on the page and in the files. Pay parity is
 * by grade band and only where each gender has the minimum number of
 * people; no per-band count is printed, so a hidden band cannot be
 * worked out from the totals. The commuting estimate uses the home area
 * each person declared and entries the company made with their sources;
 * with a missing factor or source it says so and shows no number.
 * This is not reviewed by an assurer, and the page does not say it is.
 */
export function EsgPage() {
  const i = useIntel();
  const { t } = useLocale();
  if (!i.is.settings.flags.esg || !canEsg(i.viewer)) {
    return <NotAvailable />;
  }
  const min = i.is.settings.minGroup;
  const people = esgPeople();
  const parity = payParity(people, min);
  const counts = headCounts(people);
  const em = commutingEmissions(people, i.is.distances, i.is.factor, min);
  const edit = i.viewer.role === "hr" || i.viewer.role === "gm";
  return (
    <section className={s.page} aria-labelledby="es-h">
      <PageHead id="es-h" title={t("swIntelPeople.esgTitle")}
        state={{ word: t("swW2A.esgStateNotAssured") }}
        lede={t("swIntelPeople.esgLede")}
        back={{ label: t("swIntelPeople.esgBackReports"),
          href: "#/s/reports" }}
        actions={<DownloadDoc doc={() => esgDoc(parity, counts, em, i.today,
          min)} filename="workforce-report-esg" />} />
      <Strip items={[[t("swIntelPeople.esgStatPeople"), counts.total],
        [t("swIntelPeople.esgUaeNationals"), counts.uaeShare === null
          ? t("swIntelPeople.esgNa") : `${counts.uaeShare}%`],
        [t("swIntelPeople.esgStatParity"), parity.companyPct === null
          ? t("swIntelPeople.esgNotShown") : `${parity.companyPct}%`],
        [t("swIntelPeople.esgStatCommute"), em.computed ? `${em.tonnes}`
          : t("swIntelPeople.esgNotComputed")]]} />
      <Notice title={t("swIntelPeople.esgStatusTitle")}>
        {t("swIntelPeople.esgStatusBody")}</Notice>
      <Card informational>
      <div className={s.section}>
        <SectionHeader level={2} title={t("swIntelPeople.esgParityHead")} />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swIntelPeople.esgParityCaption")}</caption>
            <thead><tr>
              <th scope="col">{t("swIntelPeople.esgColBand")}</th>
              <th scope="col">{t("swIntelPeople.esgColRatio")}</th>
            </tr></thead>
            <tbody>
              {parity.bands.map((x) => (
                <tr key={x.id}><td>{x.label}</td><td>{x.hidden
                  ? t("swIntelPeople.esgNotShownWhy", { why: x.why ?? "" })
                  : `${x.ratioPct}%`}</td>
                </tr>))}
              <tr><th scope="row">{t("swIntelPeople.esgCompanyRow")}</th><td>
                {parity.companyPct === null ? t("swIntelPeople.esgNotShown")
                  : `${parity.companyPct}%`}</td></tr>
            </tbody>
          </table>
        </div>
        <p className={s.muted}>{parity.basis}{parity.left.length > 0
          ? ` ${t("swIntelPeople.esgLeftOut",
            { list: parity.left.join(", ") })}`
          : ""}</p>
      </div>
      </Card>
      <Card informational>
      <div className={s.section}>
        <SectionHeader level={2} title={t("swIntelPeople.esgDiversityHead")} />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swIntelPeople.esgHeadcount")}</caption>
            <tbody>
              <tr><th scope="row">{t("swIntelPeople.esgRowPeople")}</th>
                <td>{counts.total}</td></tr>
              <tr><th scope="row">{t("swIntelPeople.esgRowWomen")}</th>
                <td>{counts.women}</td></tr>
              <tr><th scope="row">{t("swIntelPeople.esgRowMen")}</th>
                <td>{counts.men}</td></tr>
              <tr><th scope="row">{t("swIntelPeople.esgUaeNationals")}</th><td>
                {counts.uaeNationals} ({counts.uaeShare}%)</td></tr>
              <tr><th scope="row">{t("swIntelPeople.esgRowNationalities")}</th>
                <td>{counts.nationalities}</td></tr>
            </tbody>
          </table>
        </div>
        <p className={s.muted}>
          {t("swIntelPeople.esgCountsNote", { min })}</p>
      </div>
      </Card>
      <Card container>
      <div className={s.section}>
        <SectionHeader level={2} title={t("swIntelPeople.esgCommuteHead")} />
        {em.computed ? (
          <p className={s.body}>{t("swIntelPeople.esgCommuteAbout", {
            tonnes: em.tonnes ?? "", people: em.people,
            skipped: em.skipped })}</p>) : (
          <Notice strong title={t("swIntelPeople.esgNotComputed")}>
            {em.reason}</Notice>)}
        <ul className={s.list} aria-label={t("swIntelPeople.esgMethod")}>
          {em.method.map((m) => <li key={m} className={s.muted}>{m}</li>)}
        </ul>
        {em.computed && em.factor !== null && (
          <p className={s.muted}>{t("swIntelPeople.esgFactorLine", {
            kg: em.factor.kgPerKm ?? "", mode: em.factor.mode,
            source: em.factor.source })}</p>)}
        <Entries i={i} edit={edit} />
      </div>
      </Card>
    </section>
  );
}

function Entries(p: { i: Intel; edit: boolean }) {
  const { i } = p;
  const { t } = useLocale();
  const f = i.is.factor;
  const [kg, setKg] = useState(f.kgPerKm === null ? "" : String(f.kgPerKm));
  const [src, setSrc] = useState(f.source);
  return (
    <Card variant="flat" container>
      <div className={s.section}>
      <SectionHeader level={3} title={t("swIntelPeople.esgEntriesHead")} />
      <p className={s.muted}>{t("swIntelPeople.esgEntriesLede")}</p>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        i.do({ type: "esg-factor", factor: { mode: f.mode,
          kgPerKm: kg.trim() === "" ? null : Number(kg), source: src } });
        i.audit("reports.esg-factor-entered", "Workforce report",
          "The commuting emission factor entry was changed.");
      }}>
        <label className={s.field}>
          {t("swIntelPeople.esgFactorLabel", { mode: f.mode })}
          <input className={s.input} inputMode="decimal" value={kg}
            disabled={!p.edit} onChange={(e) => setKg(e.target.value)} />
        </label>
        <label className={s.field}>{t("swIntelPeople.esgFactorSource")}
          <input className={s.input} value={src} disabled={!p.edit}
            onChange={(e) => setSrc(e.target.value)} /></label>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={!p.edit}>{t("swIntelPeople.esgSaveFactor")}</button>
        </div>
      </form>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">
            {t("swIntelPeople.esgDistances")}</caption>
          <thead><tr>
            <th scope="col">{t("swIntelPeople.esgColArea")}</th>
            <th scope="col">{t("swIntelPeople.esgColKm")}</th>
            <th scope="col">{t("swIntelPeople.esgColSource")}</th>
            <th scope="col">{t("swIntelPeople.esgColUsed")}</th>
          </tr></thead>
          <tbody>
            {i.is.distances.map((d) => (
              <tr key={d.area}>
                <td>{d.area}</td>
                <td>
                  <input className={s.input} type="number" min={0}
                    aria-label={t("swIntelPeople.esgKmAria",
                      { area: d.area })} disabled={!p.edit}
                    value={d.km ?? ""} onChange={(e) => i.do({
                      type: "esg-distance", area: d.area,
                      km: e.target.value === "" ? null :
                        Number(e.target.value), source: d.source })} />
                </td>
                <td>
                  <input className={s.input}
                    aria-label={t("swIntelPeople.esgSourceAria",
                      { area: d.area })} disabled={!p.edit}
                    value={d.source} onChange={(e) => i.do({
                      type: "esg-distance", area: d.area, km: d.km,
                      source: e.target.value })} />
                </td>
                <td><Mark state={d.km !== null && d.source.trim() !== ""
                  ? "done" : "off"}>{d.km !== null &&
                  d.source.trim() !== "" ? t("swIntelPeople.esgYes")
                  : t("swIntelPeople.esgNo")}</Mark></td>
              </tr>))}
          </tbody>
        </table>
      </div>
      </div>
    </Card>
  );
}
