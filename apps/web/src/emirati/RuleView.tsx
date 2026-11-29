import { useMemo, useState } from "react";
import { useIntel } from "../intel/workforce/useIntel";
import s from "../intel/workforce/intel.module.css";
import type { Band } from "@payroll/engine";
import { Fig, RuleFlag, RulesTable } from "./Fig";
import { leaversOf } from "./changes";
import { sectorWord } from "./data";
import { buildModel, keysOf, type Model } from "./position";
import { useEmirati } from "./useEmirati";
import type { Say, WordKey } from "./words";

const BAND_WORD: Record<Band, WordKey> = { large: "band.large",
  mid: "band.mid", under20: "band.under20" };

/**
 * The rule view: the headcount band, the target on the chosen day, the
 * gap, "hire N more" and the indicative contribution, with a plain
 * count beside a strict count, every figure with its source, status
 * and lawyer flag. Indicative: not a notice and not a finding.
 */
export function ModelView(p: { model: Model; say: Say }) {
  const { model: m, say } = p;
  const keys = keysOf(m);
  return (
    <div className={s.section} data-rule-view={m.regime}>
      {m.headline !== null && (
        <p className={s.note} role="note" data-headline="">
          {m.headline.value}{" "}
          {m.headline.keys !== null && m.headline.keys.length > 0 &&
            <RuleFlag keys={m.headline.keys} say={say} />}
        </p>)}
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">{say("pos.title")}</caption>
          <tbody>
            {m.rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">{r.label}</th>
                <td className={s.num}>
                  <Fig id={r.id} keys={r.cell.keys} say={say}>
                    {r.cell.value}</Fig></td>
              </tr>))}
          </tbody>
        </table>
      </div>
      {m.compare.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table} data-compare="">
            <caption className="visually-hidden">{say("col.row")}</caption>
            <thead><tr><th scope="col">{say("col.row")}</th>
              <th scope="col" className={s.num}>{say("col.plain")}</th>
              <th scope="col" className={s.num}>{say("col.strict")}</th>
            </tr></thead>
            <tbody>
              {m.compare.map((c) => (
                <tr key={c.id}>
                  <th scope="row">{c.label}</th>
                  <td className={s.num}>
                    <Fig id={`${c.id}-plain`} keys={c.plain.keys}
                      say={say}>{c.plain.value}</Fig></td>
                  <td className={s.num}>
                    <Fig id={`${c.id}-strict`} keys={c.strict.keys}
                      say={say}>{c.strict.value}</Fig></td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
      {m.large !== null && (<>
        <p className={s.muted}>{say("count.help")}</p>
        <p className={s.muted}>{say("round.note")} {say("hire.note")}</p>
        <p className={s.muted}>{say("exp.note")}</p>
      </>)}
      {m.mid.length > 0 && (
        <div className={s.card} data-mid="">
          <h3 className={s.cardTitle}>{say("mid.title")}</h3>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">{say("mid.title")}
              </caption>
              <tbody>
                {m.mid.map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{r.label}</th>
                    <td className={s.num}>
                      <Fig id={r.id} keys={r.cell.keys} say={say}>
                        {r.cell.value}</Fig></td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          <p className={s.muted}>{say("exp.note")}</p>
        </div>)}
      {m.inputs.map((t) => <p key={t} className={s.muted}>{t}</p>)}
      {m.warnings.map((w) => (
        <p key={w.id} className={s.warn} role="alert" data-warning={w.id}>
          {w.text}{" "}<RuleFlag keys={w.keys} say={say} /></p>))}
      <RulesTable keys={keys} say={say} />
    </div>
  );
}

/** The card on `#/intel/emiratisation`: the day, then the model. */
export function RulePosition() {
  const e = useEmirati();
  const { settings } = useIntel();
  const [day, setDay] = useState(e.asOf);
  const leavers = leaversOf(e.state);
  const model = useMemo(() => buildModel({ say: e.say, lang: e.lang, day,
    profile: settings.sectorProfile, regime: settings.regime,
    recs: e.recs, company: e.em.company, leaverIds: leavers }),
  [e.say, e.lang, day, settings.sectorProfile, settings.regime, e.recs,
    e.em.company, leavers.join(",")]);
  const regimeWord = model.regime === "sector"
    ? e.say("regime.sector", { sector: sectorWord(settings.sectorProfile,
      e.lang) })
    : e.say("regime.private");
  return (
    <div className={s.card} aria-labelledby="pos-h">
      <h2 id="pos-h" className={s.h2}>{e.say("pos.title")}</h2>
      <p className={s.muted}>{e.say("pos.lede")}</p>
      <div className={s.row}>
        <label className={s.field}><span>{e.say("pos.date")}</span>
          <input className={s.input} type="date" value={day}
            onChange={(ev) => ev.target.value !== "" &&
              setDay(ev.target.value)} /></label>
        <span className={s.mark} data-band={model.band}>
          {e.say(BAND_WORD[model.band])}</span>
        <span className={s.mark}>{regimeWord}</span>
      </div>
      <p className={s.muted}>{e.say("pos.dateNote")}</p>
      <ModelView model={model} say={e.say} />
    </div>
  );
}

