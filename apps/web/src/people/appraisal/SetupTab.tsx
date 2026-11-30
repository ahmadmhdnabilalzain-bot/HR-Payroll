import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import {
  APPR_KINDS,
  APPR_TEMPLATES,
  apprDatesInOrder,
  type ApprCycleSpec,
  type ApprKind,
  type ApprStageDates,
} from "../../demo/data/appraisal-rules";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { growthHref, shortDay } from "../team/common";
import { fill } from "../team/words";
import { scopeText, type CycleView } from "./model";
import { W } from "./words";
import s from "./appraisal.module.css";

const DATE_FIELDS: [keyof ApprStageDates, string][] = [
  ["opens", W.opens], ["selfDue", W.stageSelf],
  ["managerDue", W.stageMgr], ["calibrationDue", W.stageCal],
  ["signoffDue", W.stageSign], ["sharedOn", W.stageShare]];

/**
 * Setup: the dates of the stages, who is included and how a rating is
 * worked out. A draft cycle is edited here and published; a published
 * one is read, and HR can still change how much goals weigh until the
 * ratings are locked. Goals and KPIs are never typed: they come from
 * the role profile and the person's own goals.
 */
export function SetupTab(p: { c: CycleView }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { c } = p;
  const isHr = state.role === "hr";
  const editable = isHr && c.made && !c.spec.published;
  const [spec, setSpec] = useState<ApprCycleSpec>(c.spec);
  const [err, setErr] = useState("");
  const depts = data.departments();
  const set = (patch: Partial<ApprCycleSpec>): void =>
    setSpec((x) => ({ ...x, ...patch }));
  const save = (publish: boolean): void => {
    if (!apprDatesInOrder(spec.dates)) {
      setErr(W.datesOrder);
      return;
    }
    setErr("");
    const next = { ...spec, published: publish };
    dispatch({ type: "appr-cycle-save", spec: next });
    toast.show(publish ? fill(W.publishedToast, { name: next.name })
      : W.savedToast);
    if (publish) location.hash = growthHref("appraisals", next.id,
      "overview");
  };
  const weightOpen = isHr && !c.closed && !c.locked && c.stage !== "draft";
  return (
    <div className={s.stack}>
      <p className={s.muted}>{W.setupLede}</p>
      <section className={s.block} aria-label={t("swPeopleRest.setupCycle")}>
        <h2 className={s.blockTitle}>{c.spec.published ? W.published
          : W.draft}</h2>
        {editable ? (
          <form className={s.block} onSubmit={(e) => {
            e.preventDefault();
            save(false);
          }}>
            <div className={s.field}>
              <label htmlFor="cn">{W.name}</label>
              <input id="cn" value={spec.name}
                onChange={(e) => set({ name: e.target.value })} />
            </div>
            <div className={s.field}>
              <label htmlFor="ck">{W.kindLabel}</label>
              <select id="ck" value={spec.kind} onChange={(e) =>
                set({ kind: e.target.value as ApprKind })}>
                {APPR_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>{k.label}</option>))}
              </select>
            </div>
            <div className={s.pair}>
              <div className={s.field}>
                <label htmlFor="ps">{W.period} {W.from}</label>
                <input id="ps" type="date" value={spec.periodStart}
                  onChange={(e) => set({ periodStart: e.target.value })} />
              </div>
              <div className={s.field}>
                <label htmlFor="pe">{W.period} {W.to}</label>
                <input id="pe" type="date" value={spec.periodEnd}
                  onChange={(e) => set({ periodEnd: e.target.value })} />
              </div>
            </div>
            <div className={s.pair}>
              {DATE_FIELDS.map(([k, label]) => (
                <div key={k} className={s.field}>
                  <label htmlFor={`d-${k}`}>{label}</label>
                  <input id={`d-${k}`} type="date" value={spec.dates[k]}
                    onChange={(e) => set({ dates: { ...spec.dates,
                      [k]: e.target.value } })} />
                </div>))}
            </div>
            <div className={s.field}>
              <label htmlFor="sc">{W.scope}</label>
              <select id="sc" value={spec.scope.mode} onChange={(e) => {
                const m = e.target.value;
                set({ scope: m === "departments"
                  ? { mode: "departments", departmentIds: [] }
                  : m === "grades" ? { mode: "grades", gradeMin: 1,
                    gradeMax: 10 } : { mode: "all" } });
              }}>
                <option value="all">{W.scopeAll}</option>
                <option value="departments">{W.scopeDept}</option>
                <option value="grades">{W.scopeGrades}</option>
              </select>
            </div>
            {spec.scope.mode === "departments" && (
              <fieldset className={s.field}>
                <legend className="label">{W.scopeDept}</legend>
                {depts.map((d) => {
                  const ids = spec.scope.mode === "departments"
                    ? spec.scope.departmentIds : [];
                  return (
                    <label key={d.id} className={s.compAsks}>
                      <input type="checkbox" checked={ids.includes(d.id)}
                        style={{ inlineSize: "auto", minBlockSize: 0,
                          marginInlineEnd: 8 }}
                        onChange={(e) => set({ scope: { mode: "departments",
                          departmentIds: e.target.checked ? [...ids, d.id]
                            : ids.filter((x) => x !== d.id) } })} />
                      {d.name.en}
                    </label>);
                })}
              </fieldset>)}
            {spec.scope.mode === "grades" && (
              <div className={s.pair}>
                {(["gradeMin", "gradeMax"] as const).map((k) => (
                  <div key={k} className={s.field}>
                    <label htmlFor={k}>{t(k === "gradeMin"
                      ? "swPeopleRest.setupFromGrade"
                      : "swPeopleRest.setupToGrade")}</label>
                    <input id={k} type="number" min={1} max={10}
                      value={spec.scope.mode === "grades"
                        ? spec.scope[k] : 1}
                      onChange={(e) => set({ scope: { mode: "grades",
                        gradeMin: spec.scope.mode === "grades"
                          ? spec.scope.gradeMin : 1,
                        gradeMax: spec.scope.mode === "grades"
                          ? spec.scope.gradeMax : 10,
                        [k]: Number(e.target.value) } })} />
                  </div>))}
              </div>)}
            <div className={s.field}>
              <label htmlFor="jb">{W.joinedBy}</label>
              <input id="jb" type="date" value={spec.joinedBy}
                onChange={(e) => set({ joinedBy: e.target.value })} />
            </div>
            {err !== "" && <p className={s.flag} role="alert">{err}</p>}
            <div className={s.actions}>
              <button type="submit"
                className={`${b.btn} ${b.secondary}`}>{W.saveDraft}</button>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => save(true)}>{W.publish}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => {
                  dispatch({ type: "appr-cycle-remove", id: c.spec.id });
                  toast.show(W.removedToast);
                  location.hash = growthHref("appraisals", "cyc-2026");
                }}>{W.removeDraft}</button>
            </div>
          </form>
        ) : (
          <dl className={s.block}>
            <div><dt className={s.pairLabel}>{W.kindLabel}</dt>
              <dd>{APPR_KINDS.find((k) => k.id === c.spec.kind)?.label}
              </dd></div>
            <div><dt className={s.pairLabel}>{W.period}</dt>
              <dd>{shortDay(c.spec.periodStart)} to {
                shortDay(c.spec.periodEnd)}</dd></div>
            {DATE_FIELDS.map(([k, label]) => (
              <div key={k}><dt className={s.pairLabel}>{label}</dt>
                <dd>{shortDay(c.spec.dates[k])}</dd></div>))}
            <div><dt className={s.pairLabel}>{W.scope}</dt>
              <dd>{scopeText(data, c.spec)}</dd></div>
          </dl>)}
      </section>
      <section className={s.block} aria-label={W.template}>
        <h2 className={s.blockTitle}>{W.template}</h2>
        <p className={s.muted}>{W.basedOn}</p>
        <ul className={s.rows}>
          {APPR_TEMPLATES.map((t) => {
            const w = state.apprWeights[c.spec.id]?.[t.id] ?? t.goalsWeight;
            return (
              <li key={t.id} className={s.row}>
                <span className={s.rowMain}>{t.name}
                  <small>{t.competencies.map((x) =>
                    `${x.title} ${x.weight}%`).join(", ")}</small></span>
                {weightOpen ? (
                  <span className={s.field}>
                    <label htmlFor={`w-${t.id}`}>{W.goalsShare}</label>
                    <select id={`w-${t.id}`} value={w} onChange={(e) => {
                      dispatch({ type: "appr-weight", cycleId: c.spec.id,
                        templateId: t.id,
                        goalsWeight: Number(e.target.value) });
                      toast.show(W.weightToast);
                    }}>
                      {[40, 50, 60, 70].map((n) => (
                        <option key={n} value={n}>{n}%</option>))}
                    </select>
                  </span>) : <span>{W.goalsShare}: {w}%</span>}
              </li>);
          })}
        </ul>
      </section>
    </div>
  );
}
