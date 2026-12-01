import { useState, type FormEvent } from "react";
import type { Lang } from "../i18n/types";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import h from "../people/hiring/hiring.module.css";
import s from "../recruiting/recruiting.module.css";
import {
  DECIDERS,
  MAX_STAGES,
  nameWhy,
  type Decider,
  type NameWhy,
  type Pair,
  type Stage,
  type StageOp,
} from "./model";
import { DECIDER, fill, pick, W } from "./words";

export interface Comp { id: string; label: string; weight: number }

export const nameWhyText = (w: NameWhy, lang: Lang): string =>
  pick({ blank: W.whyBlank, long: W.whyLong, dup: W.whyDup }[w], lang);

/** One stage of a set: its names, owner, decider and scorecard, with HR's
 * controls. A remove the store would refuse is not offered; the reason
 * is shown instead. */
export function StageRow(p: { st: Stage; stages: Stage[]; i: number;
  occupied: number; hr: boolean; comps: Comp[];
  act(op: StageOp): void }) {
  const { lang } = useLocale();
  const { st, stages, i } = p;
  const [editing, setEditing] = useState(false);
  const [en, setEn] = useState(st.label.en);
  const [ar, setAr] = useState(st.label.ar);
  const [owner, setOwner] = useState(st.owner);
  const [decider, setDecider] = useState<Decider>(st.decider);
  const [picked, setPicked] = useState<string[]>(st.scorecard);
  const [why, setWhy] = useState<string | null>(null);
  const blocked = p.occupied > 0
    ? fill(pick(W.whyInUse, lang), { n: p.occupied })
    : stages.length <= 1 ? pick(W.whyLast, lang) : null;
  const items = p.comps.filter((c) => st.scorecard.includes(c.id))
    .map((c) => c.label);
  const save = (): void => {
    const label = { en: en.trim(), ar: ar.trim() };
    const w = nameWhy(stages, label, st.id);
    if (w !== null) { setWhy(nameWhyText(w, lang)); return; }
    if (label.en !== st.label.en || label.ar !== st.label.ar) {
      p.act({ k: "rename", id: st.id, label });
    }
    if (owner.trim() !== st.owner || decider !== st.decider) {
      p.act({ k: "owner", id: st.id, owner, decider });
    }
    if (picked.join() !== st.scorecard.join()) {
      p.act({ k: "scorecard", id: st.id, scorecard: picked });
    }
    setEditing(false);
    setWhy(null);
  };
  return (
    <li className={h.stack}>
      <div className={s.row}>
        <strong>{pick(st.label, lang)}</strong>
        <span className={s.quiet}>{[st.owner, pick(DECIDER[st.decider],
          lang)].filter((x) => x !== "").join(" · ")}</span>
      </div>
      <span className={s.quiet}>{items.length === 0
        ? pick(W.noScorecard, lang) : fill(pick(W.scoreList, lang),
          { items: items.join(", ") })}</span>
      {p.hr && (
        <div className={h.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={i === 0} onClick={() => p.act({ k: "move", id: st.id,
              name: st.label.en, dir: -1 })}>{pick(W.up, lang)}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={i === stages.length - 1} onClick={() => p.act({ k:
              "move", id: st.id, name: st.label.en, dir: 1 })}>{pick(
              W.down, lang)}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setEditing(!editing)}>{pick(W.edit, lang)}
          </button>
          <button type="button" className={`${b.btn} ${b.danger}`}
            disabled={blocked !== null} onClick={() => p.act({ k: "remove",
              id: st.id, name: st.label.en, inUse: p.occupied })}>{pick(
              W.remove, lang)}</button>
        </div>
      )}
      {blocked !== null && <p className={s.note}>{blocked}</p>}
      {editing && (
        <div className={h.stack}>
          <label className={h.field}><span>{pick(W.nameEn, lang)}</span>
            <input value={en} maxLength={40}
              onChange={(e) => setEn(e.target.value)} /></label>
          <label className={h.field}><span>{pick(W.nameAr, lang)}</span>
            <input value={ar} maxLength={40}
              onChange={(e) => setAr(e.target.value)} /></label>
          <label className={h.field}><span>{pick(W.owner, lang)}</span>
            <input value={owner} maxLength={80}
              onChange={(e) => setOwner(e.target.value)} /></label>
          <label className={h.field}><span>{pick(W.decides, lang)}</span>
            <select value={decider} onChange={(e) => setDecider(
              e.target.value as Decider)}>
              {DECIDERS.map((d) => <option key={d} value={d}>{pick(
                DECIDER[d], lang)}</option>)}
            </select></label>
          <fieldset className={h.field}>
            <legend>{pick(W.scorecard, lang)}</legend>
            {p.comps.map((c) => (
              <label key={c.id}><input type="checkbox"
                checked={picked.includes(c.id)} onChange={() => setPicked(
                  (x) => x.includes(c.id) ? x.filter((y) => y !== c.id)
                    : [...x, c.id])} /> {c.label} ({c.weight}%)</label>
            ))}
          </fieldset>
          {why !== null && <p className={s.note}>{why}</p>}
          <div className={h.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={save}>{pick(W.save, lang)}</button>
          </div>
        </div>
      )}
    </li>
  );
}

/** Add a stage at the end of the set. */
export function AddStage(p: { stages: Stage[]; act(op: StageOp): void }) {
  const { lang } = useLocale();
  const [en, setEn] = useState("");
  const [ar, setAr] = useState("");
  const [owner, setOwner] = useState("");
  const [decider, setDecider] = useState<Decider>("hr");
  const [why, setWhy] = useState<string | null>(null);
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (p.stages.length >= MAX_STAGES) { setWhy(pick(W.whyMax, lang));
      return; }
    const label: Pair = { en: en.trim(), ar: ar.trim() };
    const w = nameWhy(p.stages, label, null);
    if (w !== null) { setWhy(nameWhyText(w, lang)); return; }
    p.act({ k: "add", label, owner: owner.trim(), decider });
    setEn("");
    setAr("");
    setOwner("");
    setWhy(null);
  };
  return (
    <form className={h.stack} onSubmit={submit}>
      <h2 className={s.h3}>{pick(W.addTitle, lang)}</h2>
      <label className={h.field}><span>{pick(W.nameEn, lang)}</span>
        <input value={en} maxLength={40}
          onChange={(e) => setEn(e.target.value)} /></label>
      <label className={h.field}><span>{pick(W.nameAr, lang)}</span>
        <input value={ar} maxLength={40}
          onChange={(e) => setAr(e.target.value)} /></label>
      <label className={h.field}><span>{pick(W.owner, lang)}</span>
        <input value={owner} maxLength={80}
          onChange={(e) => setOwner(e.target.value)} /></label>
      <label className={h.field}><span>{pick(W.decides, lang)}</span>
        <select value={decider} onChange={(e) => setDecider(
          e.target.value as Decider)}>
          {DECIDERS.map((d) => <option key={d} value={d}>{pick(DECIDER[d],
            lang)}</option>)}
        </select></label>
      {why !== null && <p className={s.note}>{why}</p>}
      <div className={h.actions}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>{pick(
          W.addGo, lang)}</button>
      </div>
    </form>
  );
}
