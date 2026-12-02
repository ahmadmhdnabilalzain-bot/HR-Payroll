import {
  dayrulesEvaluate,
  type DayrulesDayType,
  type DayrulesPolicy,
} from "@payroll/engine";
import { useState } from "react";
import { ExplainLink } from "../components/explain/Explain";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { hmOf } from "./clock";
import { dayExplanation, classWord, traceLines } from "./explain";
import { Facts, NumField, TimeField } from "./Fields";
import { useDr } from "./text";
import s from "./dayrules.module.css";

const TYPES: readonly DayrulesDayType[] = ["working", "rest", "holiday"];

/**
 * Try a day: a calculator, nothing saved. The clock times go through
 * the pure `dayrulesEvaluate` with the policy it is given and show the
 * class, the split of the minutes, the premium-weighted minutes and the
 * step trace, with the explain drawer.
 */
export function TryDay(p: { policy: DayrulesPolicy; version: number;
  note?: string }) {
  const { lang } = useLocale();
  const t = useDr();
  const [type, setType] = useState<DayrulesDayType>("working");
  const [inM, setIn] = useState<number | null>(480);
  const [outM, setOut] = useState<number | null>(1080);
  const [ss, setSs] = useState<number | null>(null);
  const [se, setSe] = useState<number | null>(null);
  const [clocked, setClocked] = useState(0);
  const ready = inM !== null && outM !== null;
  const r = ready ? dayrulesEvaluate({ dayType: type, inMinute: inM,
    outMinute: outM, shiftStart: ss, shiftEnd: se, breakClocked: clocked },
  p.policy) : null;
  return (
    <section aria-labelledby="try-title" data-testid="try-day">
      <Card pad="md">
        <SectionHeader id="try-title" title={t("try.title")} />
        <div className={s.cardBody}>
          <p className={s.muted}>{t("try.lede")}</p>
          {p.note !== undefined && <p className={s.note}>{p.note}</p>}
          <div className={s.fields}>
            <label className={s.field} htmlFor="try-type">
              <span>{t("try.type")}</span>
              <select id="try-type" value={type}
                onChange={(e) => setType(e.target.value as DayrulesDayType)}>
                {TYPES.map((k) => (
                  <option key={k} value={k}>{t(`try.${k}`)}</option>))}
              </select>
            </label>
            <TimeField id="try-in" label={t("try.in")} value={inM}
              onChange={setIn} />
            <TimeField id="try-out" label={t("try.out")} value={outM}
              onChange={setOut} />
            <TimeField id="try-ss" label={t("try.shiftStart")} value={ss}
              onChange={setSs} />
            <TimeField id="try-se" label={t("try.shiftEnd")} value={se}
              onChange={setSe} />
            <NumField id="try-clocked" label={t("try.clocked")}
              value={clocked} onChange={setClocked} max={480} />
          </div>
          <h3 className={s.subTitle}>{t("try.result")}</h3>
          {r === null ? <p className={s.muted}>{t("try.fill")}</p> : (
            <div data-testid="try-result">
              <Facts rows={[
                [t("try.class"), <strong key="c" className={s.cls}
                  data-cls={r.cls}>{classWord(lang, r.cls)}</strong>],
                [t("try.worked"), hmOf(r.workedMinutes)],
                [t("try.regular"), hmOf(r.regularMinutes)],
                [t("try.overtime"), hmOf(r.overtimeMinutes)],
                [t("try.outside"), hmOf(r.outsideWindowMinutes)],
                [t("try.night"), hmOf(r.nightMinutes)],
                [t("try.holidayMin"), hmOf(r.holidayMinutes)],
                [t("try.weighted"), hmOf(r.weightedMinutes)]]} />
              <ol className={s.trace}>
                {traceLines(lang, r).map((x, i) => <li key={i}>{x}</li>)}
              </ol>
              <ExplainLink explanation={dayExplanation(lang, { id:
                "dayrules:try", name: t("try.title"), date: t(`try.${type}`),
              clock: `${inM} - ${outM}`, result: r, version: p.version })}>
                {t("days.why")}</ExplainLink>
            </div>)}
        </div>
      </Card>
    </section>
  );
}
