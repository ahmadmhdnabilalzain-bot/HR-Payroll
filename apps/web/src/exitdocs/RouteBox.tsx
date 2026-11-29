import { EXIT_ROUTES, PROBATION_NOTICE_DAYS, routeDues, fils, type ExitRoute }
  from "@payroll/engine";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import t from "../ui/templates/templates.module.css";
import p from "../pay/pay.module.css";
import { NOTICE_MAX, NOTICE_MIN } from "./model";
import { basisWord, routeWord, stepWord } from "./words";

/** The choices HR makes before the document is issued. */
export interface RouteChoice {
  route: ExitRoute;
  period: string;
  served: string;
}

/** Whole days, or NaN. */
export const days = (s: string): number =>
  /^\d{1,3}$/.test(s.trim()) ? Number(s) : Number.NaN;

/** Are the notice figures usable for this route (Art 43(1), Art 9)? */
export function choiceOk(c: RouteChoice): boolean {
  const period = days(c.period);
  const served = days(c.served);
  if (Number.isNaN(period) || Number.isNaN(served)) return false;
  if (c.route === "probation") return served <= PROBATION_NOTICE_DAYS;
  return period >= NOTICE_MIN && period <= NOTICE_MAX && served <= period;
}

/**
 * Before the document is issued: how employment ends, the notice
 * figures, our reading of the article, and the steps the text names
 * (HR confirms them; nothing here checks them). Warnings on record
 * for the person are counted from the papers data.
 */
export function RouteBox(p2: { employeeId: string; value: RouteChoice;
  onChange(v: RouteChoice): void }) {
  const { t: tr } = useLocale();
  const { data } = useDemo();
  const v = p2.value;
  const steps = routeDues({ route: v.route, lastWageMonthly: fils(0n),
    noticeDays: NOTICE_MIN, noticeServedDays: NOTICE_MIN }).value.steps;
  const warned = data.papers.warnings().filter((w) =>
    w.employeeId === p2.employeeId).length;
  const probation = v.route === "probation";
  const set = (patch: Partial<RouteChoice>): void =>
    p2.onChange({ ...v, ...patch });
  return (
    <section className={p.section} aria-labelledby="xd-route">
      <h3 id="xd-route" className={p.rowText}>{tr("exitdoc.routeTitle")}</h3>
      <div className={t.form}>
        <label className={t.field}>
          <span>{tr("exitdoc.routeLabel")}</span>
          <select value={v.route} onChange={(e) => set({
            route: e.target.value as ExitRoute })}>
            {EXIT_ROUTES.map((r) => (
              <option key={r} value={r}>{routeWord(tr, r)}</option>))}
          </select>
          <small>{tr("exitdoc.routeHelp")}</small>
        </label>
        <p className={p.note}>{basisWord(tr, v.route)}</p>
        <label className={t.field}>
          <span>{tr("exitdoc.noticePeriod")}</span>
          <input inputMode="numeric" value={probation
            ? String(PROBATION_NOTICE_DAYS) : v.period}
          disabled={probation}
          onChange={(e) => set({ period: e.target.value })} />
        </label>
        <label className={t.field}>
          <span>{tr("exitdoc.noticeServed")}</span>
          <input inputMode="numeric" value={v.served}
            onChange={(e) => set({ served: e.target.value })} />
          <small>{tr("exitdoc.noticeHelp")}</small>
        </label>
        {!choiceOk(v) && (
          <p className={t.error} role="alert">{tr("exitdoc.noticeBad")}</p>)}
      </div>
      <h3 className={p.rowText}>{tr("exitdoc.stepsTitle")}</h3>
      <p className={p.note}>{tr("exitdoc.stepsLede")}</p>
      <ul className={p.list} aria-label={tr("exitdoc.stepsTitle")}>
        {steps.map((s) => (
          <li key={s.id} className={p.row}>
            <span className={p.rowText}>{stepWord(tr, s.id)}
              <small>{s.basis}</small></span>
          </li>))}
      </ul>
      {(v.route === "duty-breach" || v.route === "notice") && (
        <p className={p.note}>{warned === 0
          ? tr("exitdoc.warningsNone")
          : tr("exitdoc.warnings", { count: warned })}</p>)}
    </section>
  );
}
