import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import {
  apprDraft,
  apprMay,
  apprPace,
  apprSuggest,
  APPR_BLANK_MANAGER,
  type ApprManagerForm,
} from "../../demo/data/appraisal-rules";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit/Card";
import { useToast } from "../../ui/Toast";
import {
  canSeeEntry,
  feedbackEvidence,
  lineManagerOf,
} from "../../perf/feedback/selectors";
import { viewerOf } from "../../perf/feedback/common";
import { canSeeGaps } from "../../perf/competency/access";
import { competencyOptions, gapFor } from "../../perf/competency/selectors";
import { valueOptions } from "../../perf/values/selectors";
import { dayText } from "../words";
import { today, type ReviewView } from "./model";
import { RatingPicker, ratingWords } from "./pieces";
import { PERF_EVIDENCE } from "./words";
import s from "./appraisal.module.css";

/** The suggested rating and where it comes from, as a small card. */
export function SuggestCard(p: { basis: readonly string[];
  rating: number | null; onUse?: (() => void) | undefined }) {
  const { t } = useLocale();
  return (
    <div data-suggest="">
      <Card as="div" variant="flat" pad="md"
        informational={p.onUse === undefined}
        container={p.onUse !== undefined}>
        <div className={s.block}>
          <strong>{p.rating === null ? t("swPeopleRest.mgrNoSuggested")
            : t("swPeopleRest.mgrSuggested",
              { rating: ratingWords(p.rating) })}</strong>
          <ul className={s.basis}>
            {p.basis.map((x) => <li key={x}>{x}</li>)}
          </ul>
          {p.onUse !== undefined && p.rating !== null && (
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={p.onUse}>{t("swPeopleRest.mgrUse",
                  { rating: p.rating })}</button>
            </div>)}
        </div>
      </Card>
    </div>
  );
}

/**
 * The manager's review beside the self review. The suggested rating is
 * worked out live from the goals and the competencies chosen, with its
 * basis shown; the comment can be drafted from the person's wins and
 * their at-risk goals. The manager edits both and decides the rating.
 */
export function ManagerPanel(p: { r: ReviewView; canEdit: boolean }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { r } = p;
  const day = today(data);
  const pace = apprPace(r.cycle.spec.periodStart, day);
  const [form, setForm] = useState<ApprManagerForm>(() =>
    r.managerStarted ? r.managerForm : APPR_BLANK_MANAGER);
  const may = apprMay("manager-edit", { stage: r.cycle.stage,
    locked: r.cycle.locked, selfSubmitted: r.selfSent,
    managerSubmitted: r.managerSent });
  const shown = r.managerSent ? r.managerForm : form;
  const live = apprSuggest({ goals: r.goals, template: r.template,
    competencyRatings: Object.keys(shown.ratings).length > 0
      ? shown.ratings : r.selfForm.ratings,
    competencyBy: Object.keys(shown.ratings).length > 0 ? "manager"
      : "self", pace });
  const editable = p.canEdit && may.ok && !r.managerSent;
  const set = (patch: Partial<ApprManagerForm>): void =>
    setForm((f) => ({ ...f, ...patch }));
  const complete = form.rating !== null && form.comment.trim() !== "";
  return (
    <div className={s.block}>
      <SuggestCard basis={live.basis} rating={live.rating}
        onUse={editable ? () => set({ rating: live.rating }) : undefined} />
      <div className={s.compRow}>
        <div className={s.pair}>
          <span className={s.pairLabel}>{t("swPeopleRest.mgrSelfReview")}</span>
          <span className={s.pairLabel}>{t("swPeopleRest.mgrYourRating")}</span>
        </div>
      </div>
      {r.template.competencies.map((c) => (
        <div key={c.id} className={s.compRow}>
          <strong>{c.title}</strong>
          <div className={s.pair}>
            <div className={s.pairCell}>
              <span>{ratingWords(r.selfForm.ratings[c.id])}</span>
              {(r.selfForm.comments[c.id] ?? "") !== "" &&
                <span className={s.compAsks}>{r.selfForm.comments[c.id]}
                </span>}
            </div>
            <div className={s.pairCell}>
              {editable
                ? <RatingPicker label={t("swPeopleRest.mgrCompRating",
                  { title: c.title })}
                  value={shown.ratings[c.id]}
                  onChange={(n) => set({ ratings: { ...form.ratings,
                    [c.id]: n } })} />
                : <span>{ratingWords(shown.ratings[c.id])}</span>}
            </div>
          </div>
        </div>
      ))}
      <div className={s.field}>
        <span className="label">{t("swPeopleRest.mgrWhatWrote")}</span>
        <p className={s.pre}>
          {r.selfForm.achievements || t("swPeopleRest.mgrNothingYet")}</p>
      </div>
      <PerfEvidence r={r} />
      <div className={s.field}>
        <span className="label">{t("swPeopleRest.mgrOverall")}</span>
        {editable
          ? <RatingPicker label={t("swPeopleRest.mgrOverall")}
            value={form.rating}
            onChange={(n) => set({ rating: n })} />
          : <span>{ratingWords(shown.rating)}</span>}
      </div>
      <div className={s.field}>
        <label htmlFor="mc">{t("swPeopleRest.mgrCommentFor",
          { name: r.name })}</label>
        <textarea id="mc" value={shown.comment} disabled={!editable}
          onChange={(e) => set({ comment: e.target.value })} />
        {editable && (
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => set({ comment: apprDraft(r.name, r.goals,
                pace).text })}>{t("swPeopleRest.mgrDraftFromGoals")}</button>
          </div>)}
      </div>
      <div className={s.field}>
        <label htmlFor="mn">{t("swPeopleRest.mgrPrivateNotes",
          { name: r.name })}</label>
        <textarea id="mn" value={shown.notes} disabled={!editable}
          onChange={(e) => set({ notes: e.target.value })} />
      </div>
      {editable && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              dispatch({ type: "appr-mgr-save", reviewId: r.id, form });
              toast.show(t("swPeopleRest.mgrDraftSaved"));
            }}>{t("swPeopleRest.mgrSaveDraft")}</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!complete} onClick={() => {
              dispatch({ type: "appr-mgr-send", reviewId: r.id, form,
                on: day });
              toast.show(t("swPeopleRest.mgrSentCal"), () => dispatch({
                type: "appr-mgr-reopen", reviewId: r.id, form }));
            }}>{t("swPeopleRest.mgrSendCal")}</button>
        </div>)}
      {editable && !complete &&
        <p className={s.muted}>{t("swPeopleRest.mgrChooseRating")}</p>}
      {r.managerSent && may.ok && p.canEdit && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              dispatch({ type: "appr-mgr-reopen", reviewId: r.id,
                form: r.managerForm });
              setForm(r.managerForm);
            }}>{t("swPeopleRest.mgrTakeBack")}</button>
        </div>)}
      {!may.ok && p.canEdit && <p className={s.muted}>{may.why}</p>}
    </div>
  );
}

/**
 * The performance extras as evidence for the review, read only: the
 * feedback the person received in the cycle's period, each competency
 * with its gap, and the core values. Each part shows only while its
 * switch is on; with all three off nothing renders.
 */
function PerfEvidence(p: { r: ReviewView }) {
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const { r } = p;
  const id = r.employeeId;
  const { periodStart, periodEnd } = r.cycle.spec;
  const grades = { ...state, grades: data.grades };
  const viewer = viewerOf(state, data);
  const managerOf = lineManagerOf(data);
  const feedOn = state.perfOn.feedback;
  const compOn = state.perfOn.competency &&
    canSeeGaps(viewer, id, managerOf);
  const valuesOn = state.perfOn.values;
  if (!feedOn && !compOn && !valuesOn) return null;
  // Evidence the viewer may read; a private entry is never evidence.
  const feed = feedOn
    ? feedbackEvidence(state, id, periodStart, periodEnd)
      .filter((e) => canSeeEntry(e, viewer, managerOf)) : [];
  return (
    <>
      {feedOn && (
        <div className={s.field}>
          <span className="label">{PERF_EVIDENCE.feedback[lang]}</span>
          {feed.length === 0 ? (
            <p className={s.muted}>{PERF_EVIDENCE.feedNone[lang]}</p>
          ) : (
            <ul className={s.basis}>
              {feed.map((e) => (
                <li key={e.id}>{dayText(e.on, lang)}: {e.text}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {compOn && (
        <div className={s.field}>
          <span className="label">{PERF_EVIDENCE.competencies[lang]}</span>
          <ul className={s.basis}>
            {competencyOptions(state).map((c) => {
              const g = gapFor(grades, id, c.id);
              const text = g === null ? PERF_EVIDENCE.notAssessed[lang]
                : g > 0 ? PERF_EVIDENCE.gap[lang].replace("{n}",
                  String(g))
                  : PERF_EVIDENCE.met[lang];
              return <li key={c.id}>{c.name[lang]}: {text}</li>;
            })}
          </ul>
        </div>
      )}
      {valuesOn && (
        <div className={s.field}>
          <span className="label">{PERF_EVIDENCE.values[lang]}</span>
          <ul className={s.basis}>
            {valueOptions(state).map((v) => (
              <li key={v.id}>{v.name[lang]}</li>
            ))}
          </ul>
        </div>
      )}
      <p className={s.muted}>{PERF_EVIDENCE.readOnly[lang]}</p>
    </>
  );
}
