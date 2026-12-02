import { useState, type FormEvent } from "react";
import type { Lang } from "../i18n/types";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import css from "./Stages.module.css";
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
    <li className={css.stageRow}>
      <div className={css.stageHead}>
        <strong>{pick(st.label, lang)}</strong>
        <span className={css.meta}>{[st.owner, pick(DECIDER[st.decider],
          lang)].filter((x) => x !== "").join(" · ")}</span>
      </div>
      <span className={css.meta}>{items.length === 0
        ? pick(W.noScorecard, lang) : fill(pick(W.scoreList, lang),
          { items: items.join(", ") })}</span>
      {p.hr && (
        <div className={css.actions}>
          <Button variant="quiet" disabled={i === 0}
            onClick={() => p.act({ k: "move", id: st.id,
              name: st.label.en, dir: -1 })}>{pick(W.up, lang)}</Button>
          <Button variant="quiet" disabled={i === stages.length - 1}
            onClick={() => p.act({ k: "move", id: st.id,
              name: st.label.en, dir: 1 })}>{pick(W.down, lang)}</Button>
          <Button variant="secondary"
            onClick={() => setEditing(!editing)}>{pick(W.edit, lang)}
          </Button>
          <Button variant="danger" disabled={blocked !== null}
            onClick={() => p.act({ k: "remove", id: st.id,
              name: st.label.en, inUse: p.occupied })}>{pick(W.remove,
              lang)}</Button>
        </div>
      )}
      {blocked !== null && (
        <Card variant="tinted" tone="attention" pad="sm" informational>
          <p className={css.note}>{blocked}</p>
        </Card>
      )}
      {editing && (
        <div className={css.form}>
          <label className={css.field}><span>{pick(W.nameEn, lang)}</span>
            <input value={en} maxLength={40}
              onChange={(e) => setEn(e.target.value)} /></label>
          <label className={css.field}><span>{pick(W.nameAr, lang)}</span>
            <input value={ar} maxLength={40}
              onChange={(e) => setAr(e.target.value)} /></label>
          <label className={css.field}><span>{pick(W.owner, lang)}</span>
            <input value={owner} maxLength={80}
              onChange={(e) => setOwner(e.target.value)} /></label>
          <label className={css.field}><span>{pick(W.decides, lang)}</span>
            <select value={decider} onChange={(e) => setDecider(
              e.target.value as Decider)}>
              {DECIDERS.map((d) => <option key={d} value={d}>{pick(
                DECIDER[d], lang)}</option>)}
            </select></label>
          <fieldset className={css.fieldset}>
            <legend>{pick(W.scorecard, lang)}</legend>
            {p.comps.map((c) => (
              <label key={c.id} className={css.check}><input
                type="checkbox" checked={picked.includes(c.id)}
                onChange={() => setPicked((x) => x.includes(c.id)
                  ? x.filter((y) => y !== c.id) : [...x, c.id])} /> {c.label}
                {" "}({c.weight}%)</label>
            ))}
          </fieldset>
          {why !== null && (
            <Card variant="tinted" tone="attention" pad="sm" informational>
              <p className={css.note}>{why}</p>
            </Card>
          )}
          <div className={css.actions}>
            <Button variant="primary" onClick={save}>{pick(W.save, lang)}
            </Button>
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
    <Card container as="section" labelledBy="stage-add-h" pad="none">
      <div className={css.head}>
        <SectionHeader level={2} id="stage-add-h"
          title={pick(W.addTitle, lang)} />
      </div>
      <div className={css.body}>
        <form className={css.form} onSubmit={submit}>
          <label className={css.field}><span>{pick(W.nameEn, lang)}</span>
            <input value={en} maxLength={40}
              onChange={(e) => setEn(e.target.value)} /></label>
          <label className={css.field}><span>{pick(W.nameAr, lang)}</span>
            <input value={ar} maxLength={40}
              onChange={(e) => setAr(e.target.value)} /></label>
          <label className={css.field}><span>{pick(W.owner, lang)}</span>
            <input value={owner} maxLength={80}
              onChange={(e) => setOwner(e.target.value)} /></label>
          <label className={css.field}><span>{pick(W.decides, lang)}</span>
            <select value={decider} onChange={(e) => setDecider(
              e.target.value as Decider)}>
              {DECIDERS.map((d) => <option key={d} value={d}>{pick(
                DECIDER[d], lang)}</option>)}
            </select></label>
          {why !== null && (
            <Card variant="tinted" tone="attention" pad="sm" informational>
              <p className={css.note}>{why}</p>
            </Card>
          )}
          <div className={css.actions}>
            <Button type="submit" variant="secondary">{pick(W.addGo,
              lang)}</Button>
          </div>
        </form>
      </div>
    </Card>
  );
}
