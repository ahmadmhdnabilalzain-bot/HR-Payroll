import type { Lang } from "../i18n/types";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import type { CandView } from "../recruiting/log";
import { reqByKey } from "../recruiting/reqs";
import { Button } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import css from "./Stages.module.css";
import { placesOf, type Stage } from "./model";
import { customFor, inStage } from "./view";
import { DECIDER, fill, pick, W } from "./words";

/**
 * The custom columns of one requisition's pipeline (the Board renders
 * these instead of the five default columns while the switch is on and
 * the job has a set). Each column names its owner and decider and its
 * scorecard; HR moves a candidate one stage back or on, in the order.
 */
export function StageColumns(p: { reqKey: string; cands: CandView[] }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const stages = customFor(data, state, p.reqKey) ?? [];
  const req = reqByKey(data, state, p.reqKey);
  const places = placesOf(state.stageLog);
  const comps = req === null ? [] : data.recruiting.competencies(
    req.jobKey);
  const move = (candId: string, to: string): void => {
    if (req === null) return;
    dispatch({ type: "stages-edit", key: req.jobKey,
      op: { k: "place", candId, to }, by: personFor(data, state.role),
      role: state.role, on: data.hiring.asOf });
  };
  const hr = state.role === "hr";
  return (
    <div className={css.region}>
      {stages.map((st, i) => {
        const here = inStage(p.cands, places, stages, st.id);
        return (
          <Column key={st.id} st={st} i={i} stages={stages}
            here={here} hr={hr} move={move}
            scoreText={scoreList(st, comps, lang)} />
        );
      })}
    </div>
  );
}

function scoreList(st: Stage, comps: { id: string; label: string;
  weight: number }[], lang: Lang): string {
  const picked = comps.filter((c) => st.scorecard.includes(c.id));
  if (picked.length === 0) return "";
  const items = picked.map((c) => `${c.label} ${c.weight}%`).join(", ");
  return fill(pick(W.scoreList, lang), { items });
}

function Column(p: { st: Stage; i: number; stages: Stage[];
  here: CandView[]; hr: boolean; scoreText: string;
  move(candId: string, to: string): void }) {
  const { lang } = useLocale();
  const { st, i, stages, here } = p;
  const label = pick(st.label, lang);
  const prev = stages[i - 1];
  const next = stages[i + 1];
  const owner = [st.owner, pick(DECIDER[st.decider], lang)]
    .filter((x) => x !== "").join(" · ");
  return (
    <div className={css.col} role="group" aria-label={`${label}, ` +
      `${here.length}`}>
      <Card variant="flat" pad="md" container>
        <SectionHeader level={3} title={label} count={here.length} />
        <span className={css.meta}>{owner}</span>
        <span className={css.meta}>{p.scoreText === ""
          ? pick(W.noScorecard, lang) : p.scoreText}</span>
        <div className={css.cands}>
          {here.map((c) => (
            <Card key={c.id} variant="flat" pad="sm" container
              className={css.cand}>
              <a className={css.candName} href={itemHref("rec-candidate",
                c.id)}>{c.name}</a>
              {p.hr && (
                <div className={css.candActions}>
                  {prev !== undefined && (
                    <Button variant="secondary"
                      onClick={() => p.move(c.id, prev.id)}>{fill(pick(
                      W.moveBack, lang), { stage: pick(prev.label, lang) })}
                    </Button>)}
                  {next !== undefined && (
                    <Button variant="secondary"
                      onClick={() => p.move(c.id, next.id)}>{fill(pick(
                      W.moveNext, lang), { stage: pick(next.label, lang) })}
                    </Button>)}
                </div>
              )}
            </Card>
          ))}
          {here.length === 0 && <span className={css.quiet}>{pick(
            W.nobody, lang)}</span>}
        </div>
      </Card>
    </div>
  );
}
