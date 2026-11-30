import { useState } from "react";
import type { RankWeights } from "../../demo/recruiting-state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { nameOf } from "../log";
import {
  CRITERIA,
  DEFAULT_WEIGHTS,
  weightsOf,
  weightsProblem,
  type Criterion,
  type WeightsProblem,
} from "../rank/weights";
import { useRec } from "../useRec";
import s from "../recruiting.module.css";
import { useSay, type AtsKey } from "./words";

const LABEL: Record<Criterion, AtsKey> = { skills: "w.skills",
  years: "w.years", education: "w.education", interview: "w.interview" };
const WHY: Record<WeightsProblem, AtsKey> = { whole: "w.whole",
  sum: "w.badSum", target: "w.badTarget" };

type Draft = Record<keyof RankWeights, string>;
const draftOf = (w: RankWeights): Draft => ({ skills: String(w.skills),
  years: String(w.years), education: String(w.education),
  interview: String(w.interview), targetYears: String(w.targetYears) });
const valueOf = (d: Draft): RankWeights => ({ skills: Number(d.skills),
  years: Number(d.years), education: Number(d.education),
  interview: Number(d.interview), targetYears: Number(d.targetYears) });

/**
 * The requisition's weights: shown to everyone who sees the ranking,
 * changed by HR and the General Manager only. A change is a log entry
 * that keeps the weights before it (the undo and the trail).
 */
export function Weights(p: { reqKey: string; title: string }) {
  const rec = useRec();
  const say = useSay();
  const { lang } = useLocale();
  const now = weightsOf(rec.state, p.reqKey);
  const [d, setD] = useState<Draft>(() => draftOf(now.weights));
  const office = rec.role === "hr" || rec.role === "gm";
  const w = valueOf(d);
  const why = weightsProblem(w);
  const sum = CRITERIA.reduce((n, c) => n + (Number(d[c]) || 0), 0);
  const save = (to: RankWeights): void => {
    rec.run({ kind: "rank-weights", reqKey: p.reqKey, weights: to,
      before: now.weights }, say("w.saved", { title: p.title }));
    setD(draftOf(to));
  };
  const field = (k: keyof RankWeights, label: string) => (
    <label key={k} className={s.field}>{label}
      <input inputMode="numeric" value={d[k]} readOnly={!office}
        onChange={(e) => setD({ ...d, [k]: e.target.value.replace(
          /\D/g, "") })} /></label>);
  return (
    <form className={s.group} aria-labelledby="w-h" onSubmit={(e) => {
      e.preventDefault(); if (office && why === null) save(w); }}>
      <h2 id="w-h" className={s.h3}>{say("w.title")}</h2>
      <p className={s.quiet}>{now.set === null ? say("w.defaults")
        : say("w.setBy", { name: nameOf(rec.data, now.set.by),
          date: formatDate(now.set.on, lang) })}</p>
      <div className={s.grid2}>
        {CRITERIA.map((c) => field(c, say(LABEL[c])))}
        {field("targetYears", say("w.target"))}
      </div>
      <p className={s.quiet} role="status">{say("w.sum", { n: sum })}
        {why !== null && <> {say(WHY[why])}</>}</p>
      {office ? (
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={why !== null}>{say("w.save")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => save(DEFAULT_WEIGHTS)}>{say("w.reset")}</button>
        </div>
      ) : <p className={s.quiet}>{say("w.read")}</p>}
    </form>
  );
}
