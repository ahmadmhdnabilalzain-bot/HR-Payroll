import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { mayRecord } from "./actions";
import { DEFAULT_BANDS } from "./bradford";
import { BradfordExplain, useBandWord } from "./BradfordExplain";
import { bradfordSettings, overBand, type Flagged } from "./bradfordView";
import s from "./absence.module.css";

/** Whole numbers above zero, in any order, or null when one is not. */
export function parseBands(text: string): number[] | null {
  const parts = text.split(/[,\s]+/).filter((x) => x !== "");
  const nums = parts.map(Number);
  if (nums.length === 0 || nums.some((n) => !Number.isInteger(n) ||
    n < 1)) return null;
  return [...new Set(nums)].sort((x, y) => x - y).slice(0, 6);
}

function BradfordSetting() {
  const { t } = useLocale();
  const { state, dispatch } = useDemo();
  const set = bradfordSettings(state);
  const [on, setOn] = useState(set.on);
  const [text, setText] = useState(set.bands.join(", "));
  const [bad, setBad] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <Card as="section" labelledBy="bfs-title" pad="md" container>
      <SectionHeader id="bfs-title" title={t("absence.bfSetTitle")} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        const bands = parseBands(text);
        setSaved(false);
        setBad(bands === null);
        if (bands === null) return;
        dispatch({ type: "absence-settings", settings: { bradfordOn: on,
          bradfordBands: bands } });
        setText(bands.join(", "));
        setSaved(true);
      }}>
        <label className={s.field}>
          <span><input type="checkbox" checked={on}
            onChange={(e) => setOn(e.target.checked)} />
          {" "}{t("absence.bfSwitch")}</span></label>
        <label className={s.field}>{t("absence.bfBands")}
          <input value={text} dir="ltr" inputMode="numeric"
            placeholder={DEFAULT_BANDS.join(", ")}
            onChange={(e) => setText(e.target.value)} /></label>
        {bad && <p role="alert" className={s.quiet}>
          {t("absence.bfBandsBad")}</p>}
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {t("absence.save")}</button>
        {saved && <p role="status" className={s.quiet}>
          {t("absence.bfSaved")}</p>}
      </form>
    </Card>
  );
}

function Row(p: { f: Flagged }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const [open, setOpen] = useState(false);
  const word = useBandWord();
  const { f } = p;
  return (
    <tr>
      <td><a className={s.link}
        href={hrefOf("absence", "person", f.employeeId)}>
        {f.name}</a></td>
      <td>{f.result.s}</td>
      <td>{f.result.d}</td>
      <td>{f.result.score}</td>
      <td>{word(f.result.score, bradfordSettings(state).bands)}</td>
      <td>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-label={t("absence.bfWhyFor", { name: f.name })}
          onClick={() => setOpen(true)}>{t("absence.bfWhy")}</button>
        <BradfordExplain employeeId={f.employeeId} name={f.name}
          open={open} onClose={() => setOpen(false)} />
      </td>
    </tr>
  );
}

/** `#/absence/bradford`: the list of people over a band, for HR and
 * the General Manager. Off by default; flag only, no pay effect. */
export function Bradford() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  if (state.role !== "hr" && state.role !== "gm") return <p
    className={s.quiet}>{t("absence.outside")}</p>;
  const { on, bands } = bradfordSettings(state);
  const rows = on ? overBand(data, state) : [];
  return (
    <div className={tp.page}>
      <PageHead title={t("absence.bfTitle")} lede={t("absence.bfLede")}
        back={{ label: t("absence.bfBack"), href: hrefOf("absence") }} />
      {!on ? <p className={s.quiet}>{t("absence.bfOff")}</p> : (
        <Card as="section" labelledBy="bfo-title" pad="md" container>
          <SectionHeader id="bfo-title"
            title={`${t("absence.bfOverTitle")} (${rows.length})`} />
          <p className={s.lede}>{t("absence.bfOverLede")} {t(
            "absence.bfBandsLine", { list: bands.join(", ") })}</p>
          {rows.length === 0 ? <p className={s.quiet}>
            {t("absence.bfNone")}</p> : (
            <div className={s.scroll} role="region" tabIndex={0}
              aria-label={t("absence.bfScore")}>
            <table className={s.table}>
              <caption className={s.caption}>
                {t("absence.bfOverTitle")}</caption>
              <thead><tr>
                <th scope="col">{t("absence.bfPerson")}</th>
                <th scope="col">{t("absence.bfSpells")}</th>
                <th scope="col">{t("absence.bfDays")}</th>
                <th scope="col">{t("absence.bfScore")}</th>
                <th scope="col">{t("absence.bfBand")}</th>
                <th scope="col">{t("absence.bfWhy")}</th>
              </tr></thead>
              <tbody>{rows.map((f) => <Row key={f.employeeId} f={f} />)}
              </tbody>
            </table></div>)}
        </Card>)}
      {mayRecord(state) && <BradfordSetting />}
    </div>
  );
}
