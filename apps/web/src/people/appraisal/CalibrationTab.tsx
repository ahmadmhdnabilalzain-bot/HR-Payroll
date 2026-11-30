import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import { apprMay } from "../../demo/data/appraisal-rules";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { Sheet } from "../../ui/templates";
import { shortDay, useMe } from "../team/common";
import { fill } from "../team/words";
import { type CycleView, type ReviewView } from "./model";
import { RatingPicker, SpreadChart, ratingWords } from "./pieces";
import { flagsOf, spreadBy } from "./progress";
import { freshId } from "./record";
import { W } from "./words";
import s from "./appraisal.module.css";

type By = "all" | "department" | "grade";

/**
 * Calibration: the spread of ratings against the target curve, the
 * ratings the app flags by itself, a move with a reason, the lock, and
 * the General manager's sign-off that shares the results.
 */
export function CalibrationTab(p: { c: CycleView; rows: ReviewView[] }) {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const toast = useToast();
  const me = useMe();
  const [by, setBy] = useState<By>("all");
  const [moving, setMoving] = useState<ReviewView | null>(null);
  const [to, setTo] = useState(3);
  const [reason, setReason] = useState("");
  const { c, rows } = p;
  const day = data.people.asOf;
  const ctx = { stage: c.stage, locked: c.locked, selfSubmitted: true,
    managerSubmitted: true };
  const mayMove = apprMay("calibrate", ctx).ok &&
    (state.role === "hr" || state.role === "gm");
  const flags = c.closed ? [] : flagsOf(rows);
  const rated = rows.filter((r) => r.finalRating !== null);
  const missing = rows.filter((r) => r.managerId !== null &&
    !r.managerSent && r.final === null);
  const groups = spreadBy(rows, by);
  const flagsOn = (id: string) => flags.filter((f) => f.reviewId === id);
  const signed = state.apprSigned[c.spec.id];
  const moves = state.apprMoves.filter((m) => rows.some((r) =>
    r.id === m.reviewId));
  const nameOf = (id: string): string => data.people.person(id)?.name.en
    ?? id;
  const save = (): void => {
    if (moving === null) return;
    if (reason.trim() === "") return;
    const move = { id: freshId("mv", state.apprMoves),
      reviewId: moving.id, from: moving.finalRating ?? 3, to,
      reason: reason.trim(), byId: me.id, on: day };
    dispatch({ type: "appr-move", move });
    setMoving(null);
    setReason("");
    toast.show(W.moved, () => dispatch({ type: "appr-move-undo",
      id: move.id }));
  };
  return (
    <div className={s.stack}>
      {c.stage === "draft" || c.stage === "self" || c.stage === "manager"
        ? <p className={s.muted}>{W.noCal} {t("swPeopleRest.calRatingsSoFar",
          { n: rated.length })}</p> : null}
      <section className={s.block} aria-label={W.spread}>
        <h2 className={s.blockTitle}>{W.spread}</h2>
        <div className={s.actions} role="group"
          aria-label={t("swPeopleRest.calGroupBy")}>
          {(["all", "department", "grade"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={by === k}
              className={`${b.btn} ${by === k ? b.primary : b.secondary}`}
              onClick={() => setBy(k)}>{W.by[k]}</button>))}
        </div>
        <p className={s.muted}>{t("swPeopleRest.calBarNote")}</p>
        <div className={s.spreadGroups}>
          {groups.map((g) => (
            <div key={g.key} className={s.block}>
              <strong>{g.label}, {fill(W.people, { n: g.count })}</strong>
              <SpreadChart rows={g.rows}
                label={t("swPeopleRest.calRatingsChart",
                { group: g.label })} />
            </div>))}
          {groups.length === 0 && <p>{t("swPeopleRest.calNoRatings")}</p>}
        </div>
      </section>
      <section className={s.block} aria-label={W.flags}>
        <h2 className={s.blockTitle}>{W.flags}</h2>
        {flags.length === 0 ? <p>{W.flagsNone}</p> : (
          <ul className={s.rows}>
            {rows.filter((r) => flagsOn(r.id).length > 0).map((r) => (
              <li key={r.id} className={s.row}>
                <a className={s.rowMain}
                  href={hrefOf("people", "appraisal", r.id)}>
                  {t("swPeopleRest.calRatedLine", { name: r.name,
                    rating: r.finalRating ?? "" })}
                  {flagsOn(r.id).map((f) => (
                    <small key={f.kind} className={s.flag}>
                      {W.flagKind[f.kind]}. {f.text}</small>))}
                </a>
                {mayMove && (
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => { setMoving(r); setTo(r.finalRating ?? 3);
                      setReason(""); }}>{W.move}</button>)}
              </li>))}
          </ul>)}
      </section>
      <section className={s.block}
        aria-label={t("swPeopleRest.calRatingsTitle")}>
        <h2 className={s.blockTitle}>{t("swPeopleRest.calRatingsTitle")}</h2>
        <ul className={s.rows}>
          {rated.map((r) => (
            <li key={r.id} className={s.row}>
              <a className={s.rowMain}
                href={hrefOf("people", "appraisal", r.id)}>
                {r.name}
                <small>{t("swPeopleRest.calSuggestedLine", {
                  dept: r.departmentText, manager: r.managerName,
                  rating: r.suggestion.rating
                    ?? t("swPeopleRest.calSuggestedNone") })}</small></a>
              <span className={s.actions}>
                <span>{ratingWords(r.finalRating)}</span>
                {mayMove && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    aria-label={`${W.move}: ${r.name}`}
                    onClick={() => { setMoving(r); setTo(r.finalRating ?? 3);
                      setReason(""); }}>{W.move}</button>)}
              </span>
            </li>))}
          {rated.length === 0 && <li className={s.row}>{t(
            "swPeopleRest.calNoRatings")}</li>}
        </ul>
      </section>
      {moves.length > 0 && (
        <section className={s.block}
          aria-label={t("swPeopleRest.calMovesTitle")}>
          <h2 className={s.blockTitle}>{t("swPeopleRest.calMovesTitle")}</h2>
          <ul className={s.rows}>
            {moves.map((m) => (
              <li key={m.id} className={s.row}>
                <span className={s.rowMain}>
                  {nameOf(rows.find((r) => r.id === m.reviewId)
                    ?.employeeId ?? "")}: {fill(W.moveWas,
                    { from: m.from, to: m.to })}
                  <small>{t("swPeopleRest.calMoveNote", { reason: m.reason,
                    name: nameOf(m.byId),
                    date: shortDay(m.on) })}</small></span>
                {mayMove && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => dispatch({ type: "appr-move-undo",
                      id: m.id })}>{W.moveUndo}</button>)}
              </li>))}
          </ul>
        </section>)}
      <section className={s.block} aria-label={t("swPeopleRest.calLockTitle")}>
        <h2 className={s.blockTitle}>{t("swPeopleRest.calLockTitle")}</h2>
        {c.locked && !c.closed && <p>{W.lockLede}</p>}
        {signed !== undefined && <p>{fill(W.signedBy, { name:
          nameOf(signed.byId), date: shortDay(signed.on) })}</p>}
        {missing.length > 0 && c.stage === "calibration" && (
          <p className={s.flag}>{fill(W.calMissing, { n: missing.length })}
          </p>)}
        <div className={s.actions}>
          {state.role === "hr" && apprMay("lock", ctx).ok && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => {
                dispatch({ type: "appr-lock", cycleId: c.spec.id, on: day });
                toast.show(W.locked, () => dispatch({ type: "appr-unlock",
                  cycleId: c.spec.id }));
              }}>{W.lock}</button>)}
          {state.role === "hr" && c.locked && !c.closed && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => dispatch({ type: "appr-unlock",
                cycleId: c.spec.id })}>{W.unlock}</button>)}
          {state.role === "gm" && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!apprMay("sign-off", ctx).ok}
              onClick={() => {
                dispatch({ type: "appr-signoff", cycleId: c.spec.id,
                  byId: me.id, on: day });
                toast.show(W.signedToast, () => dispatch({
                  type: "appr-signoff-undo", cycleId: c.spec.id }));
              }}>{W.signoff}</button>)}
        </div>
        {state.role === "gm" && !apprMay("sign-off", ctx).ok &&
          !c.closed && (
          <p className={s.muted}>{c.stage === "calibration" ? W.signWait
            : W.signNeedLock}</p>)}
        {state.role === "hr" && c.stage === "calibration" &&
          <p className={s.muted}>{W.lockWhy}</p>}
      </section>
      <Sheet open={moving !== null} onClose={() => setMoving(null)}
        title={moving === null ? "" : fill(W.moveTitle,
          { name: moving.name })}>
        <form className={s.block} onSubmit={(e) => {
          e.preventDefault();
          save();
        }}>
          <div className={s.field}>
            <span className="label">{W.moveTo}</span>
            <RatingPicker label={W.moveTo} value={to} onChange={setTo} />
          </div>
          <div className={s.field}>
            <label htmlFor="mr">{W.moveReason}</label>
            <textarea id="mr" value={reason}
              onChange={(e) => setReason(e.target.value)} />
          </div>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={reason.trim() === ""}>{W.moveSave}</button>
        </form>
      </Sheet>
    </div>
  );
}
