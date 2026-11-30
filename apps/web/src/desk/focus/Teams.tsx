import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { useDo } from "../ui";
import s from "../desk.module.css";
import { filsFromText, IDEA, SMALL_TEAM, type Picture } from "./model";
import { useWords } from "./words";

/** Counts by team, in name order; never a person, never a ranking. */
export function Teams(p: { pic: Picture; cost: boolean }) {
  const say = useWords();
  const { lang } = useLocale();
  const hours = (m: number): string => (m / 60).toFixed(1);
  return (
    <section className={s.section} aria-labelledby="focus-teams">
      <h2 className={s.h2} id="focus-teams">{say("s.teams")}</h2>
      <div className={s.tableWrap}>
        <table className={s.table} aria-label={say("s.teams")}>
          <thead><tr>
            <th>{say("tm.team")}</th><th>{say("tm.people")}</th>
            <th>{say("tm.held")}</th><th>{say("tm.hours")}</th>
            {p.cost && <th>{say("tm.cost")}</th>}
            <th>{say("tm.cutMeetings")}</th>
            <th>{say("tm.cutMinutes")}</th></tr></thead>
          <tbody>
            {p.pic.teams.map((t) => (
              <tr key={t.key}>
                <td>{t.name[lang]}</td><td>{t.people}</td>
                <td>{t.held}</td><td>{hours(t.heldMinutes)}</td>
                {p.cost && <td>{t.cost === null ? say("f.notComputed")
                  : <Money value={t.cost} size="sm" />}</td>}
                <td>{t.cutMeetings}</td><td>{t.cutMinutes}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
      <p className={s.muted}>{say("tm.note", { n: SMALL_TEAM })}</p>
    </section>
  );
}

/** The grade-band rate table (HR and the GM): shown, and set here. */
export function Rates(p: { pic: Picture }) {
  const say = useWords();
  const act = useDo();
  const [grade, setGrade] = useState(1);
  const [text, setText] = useState("");
  const [err, setErr] = useState(false);
  const set = (): void => {
    const v = filsFromText(text);
    setErr(v === null || v === 0n);
    if (v === null || v === 0n) return;
    setText("");
    act.log({ idea: IDEA, kind: "rate-set", ref: `grade-${String(grade)}`,
      data: { fils: Number(v) } }, say("r.said"));
  };
  return (
    <section className={s.section} aria-labelledby="focus-rates">
      <h2 className={s.h2} id="focus-rates">{say("s.rates")}</h2>
      <div className={s.tableWrap}>
        <table className={s.table} aria-label={say("s.rates")}>
          <thead><tr><th>{say("r.grade")}</th><th>{say("r.rate")}</th>
            <th>{say("r.source")}</th></tr></thead>
          <tbody>
            {p.pic.rates.map((r) => (
              <tr key={r.grade}>
                <td>{r.grade}</td>
                <td><Money value={r.perHour} size="sm" /></td>
                <td>{say(r.source === "entered" ? "r.entered"
                  : "r.sample")}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
      <div className={s.form}>
        <div className={s.row}>
          <label className={s.field}>{say("r.pick")}
            <select className={s.input} value={grade}
              onChange={(e) => setGrade(Number(e.target.value))}>
              {p.pic.rates.map((r) => (
                <option key={r.grade} value={r.grade}>{r.grade}</option>))}
            </select></label>
          <label className={s.field}>{say("r.amount")}
            <input className={s.input} inputMode="decimal" value={text}
              onChange={(e) => setText(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={set}>{say("r.set")}</button>
        </div>
        {err && <p className={s.warn} role="alert">{say("r.err")}</p>}
        <p className={s.muted}>{say("r.note")}</p>
      </div>
    </section>
  );
}
