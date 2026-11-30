import { useState } from "react";
import { commutingEmissions, headCounts, payParity } from "./data";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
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
      <PageHead id="es-h" title="Workforce report for ESG reporting"
        state={{ word: "Not assured" }}
        lede={"Pay parity, Emiratisation and diversity counts and a " +
          "commuting estimate, with the method shown. For the company's " +
          "own reporting."}
        back={{ label: "Reports", href: "#/s/reports" }}
        actions={<DownloadDoc doc={() => esgDoc(parity, counts, em, i.today,
          min)} filename="workforce-report-esg" />} />
      <Strip items={[["People counted", counts.total],
        ["UAE nationals", counts.uaeShare === null ? "n/a"
          : `${counts.uaeShare}%`],
        ["Pay parity, bands shown", parity.companyPct === null ? "Not shown"
          : `${parity.companyPct}%`],
        ["Commuting, tonnes CO2e a year", em.computed ? `${em.tonnes}`
          : "Not computed"]]} />
      <Notice title="Status">Prepared by the company from its own records.
        It has not been reviewed by an assurer.</Notice>
      <div className={s.section}>
        <h2 className={s.h2}>Gender pay parity by grade band</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">Pay parity by grade band
            </caption>
            <thead><tr><th scope="col">Grade band</th>
              <th scope="col">Women's average basic pay, as a percentage
                of men's</th></tr></thead>
            <tbody>
              {parity.bands.map((x) => (
                <tr key={x.id}><td>{x.label}</td><td>{x.hidden
                  ? `Not shown: ${x.why ?? ""}` : `${x.ratioPct}%`}</td>
                </tr>))}
              <tr><th scope="row">Company, bands shown</th><td>
                {parity.companyPct === null ? "Not shown"
                  : `${parity.companyPct}%`}</td></tr>
            </tbody>
          </table>
        </div>
        <p className={s.muted}>{parity.basis}{parity.left.length > 0
          ? ` Left out of the company figure: ${parity.left.join(", ")}.`
          : ""}</p>
      </div>
      <div className={s.section}>
        <h2 className={s.h2}>Emiratisation and diversity</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">Headcount</caption>
            <tbody>
              <tr><th scope="row">People</th><td>{counts.total}</td></tr>
              <tr><th scope="row">Women</th><td>{counts.women}</td></tr>
              <tr><th scope="row">Men</th><td>{counts.men}</td></tr>
              <tr><th scope="row">UAE nationals</th><td>
                {counts.uaeNationals} ({counts.uaeShare}%)</td></tr>
              <tr><th scope="row">Nationalities</th>
                <td>{counts.nationalities}</td></tr>
            </tbody>
          </table>
        </div>
        <p className={s.muted}>Company-wide counts only. Any breakdown with
          fewer than {min} people is not shown.</p>
      </div>
      <div className={s.section}>
        <h2 className={s.h2}>Commuting estimate</h2>
        {em.computed ? (
          <p className={s.body}>About {em.tonnes} tonnes CO2e a year for
            {" "}{em.people} people ({em.skipped} have no declared area or
            distance).</p>) : (
          <Notice strong title="Not computed">{em.reason}</Notice>)}
        <ul className={s.list} aria-label="Method">
          {em.method.map((m) => <li key={m} className={s.muted}>{m}</li>)}
        </ul>
        {em.computed && em.factor !== null && (
          <p className={s.muted}>Factor: {em.factor.kgPerKm} kg CO2e per km
            ({em.factor.mode}). Source: {em.factor.source}</p>)}
        <Entries i={i} edit={edit} />
      </div>
    </section>
  );
}

function Entries(p: { i: Intel; edit: boolean }) {
  const { i } = p;
  const f = i.is.factor;
  const [kg, setKg] = useState(f.kgPerKm === null ? "" : String(f.kgPerKm));
  const [src, setSrc] = useState(f.source);
  return (
    <div className={s.card}>
      <h3 className={s.cardTitle}>Entries and their sources</h3>
      <p className={s.muted}>Home areas are declared by staff and used here
        in groups only. Every distance and the factor need a stated source;
        without one they are not used.</p>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        i.do({ type: "esg-factor", factor: { mode: f.mode,
          kgPerKm: kg.trim() === "" ? null : Number(kg), source: src } });
        i.audit("reports.esg-factor-entered", "Workforce report",
          "The commuting emission factor entry was changed.");
      }}>
        <label className={s.field}>Emission factor (kg CO2e per km, {f.mode})
          <input className={s.input} inputMode="decimal" value={kg}
            disabled={!p.edit} onChange={(e) => setKg(e.target.value)} />
        </label>
        <label className={s.field}>Source of the factor
          <input className={s.input} value={src} disabled={!p.edit}
            onChange={(e) => setSrc(e.target.value)} /></label>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={!p.edit}>Save the factor</button>
        </div>
      </form>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">Distances</caption>
          <thead><tr><th scope="col">Home area</th>
            <th scope="col">km one way</th><th scope="col">Source</th>
            <th scope="col">Used</th></tr></thead>
          <tbody>
            {i.is.distances.map((d) => (
              <tr key={d.area}>
                <td>{d.area}</td>
                <td>
                  <input className={s.input} type="number" min={0}
                    aria-label={`km one way, ${d.area}`} disabled={!p.edit}
                    value={d.km ?? ""} onChange={(e) => i.do({
                      type: "esg-distance", area: d.area,
                      km: e.target.value === "" ? null :
                        Number(e.target.value), source: d.source })} />
                </td>
                <td>
                  <input className={s.input}
                    aria-label={`Source, ${d.area}`} disabled={!p.edit}
                    value={d.source} onChange={(e) => i.do({
                      type: "esg-distance", area: d.area, km: d.km,
                      source: e.target.value })} />
                </td>
                <td><Mark state={d.km !== null && d.source.trim() !== ""
                  ? "done" : "off"}>{d.km !== null &&
                  d.source.trim() !== "" ? "Yes" : "No"}</Mark></td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
