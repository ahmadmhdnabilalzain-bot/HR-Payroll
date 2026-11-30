import { EXIT_ROUTES, PROBATION_NOTICE_DAYS, routeDues, fils, type ExitRoute }
  from "@payroll/engine";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import t from "../ui/templates/templates.module.css";
import p from "../pay/pay.module.css";
import {
  mayAddNotice,
  NOTICE_MIN,
  noticeFor,
  resolveChoice,
  choiceOk,
  type RouteChoice,
} from "./model";
import type { ServedFigures } from "./served";
import { CompanySettings, ContractNotice } from "./Settings";
import { basisWord, routeWord, stepWord } from "./words";

/**
 * Before the document is issued: how employment ends, the notice
 * figures, our reading of the article, and the steps the text names
 * (HR confirms them; nothing here checks them). Warnings on record
 * for the person are counted from the papers data. The notice period
 * starts from the person's contract, else the company default (40
 * days); the days served start as the whole period, so HR changes them
 * only when the person did not work all of it. HR may take the owed
 * allowance out of this one case, or add a notice line on closure, each
 * with a reason that stays on the document.
 */
export function RouteBox(p2: { employeeId: string; value: RouteChoice;
  served: ServedFigures; onChange(v: RouteChoice): void }) {
  const { t: tr } = useLocale();
  const { data, state } = useDemo();
  const v = p2.value;
  const contract = noticeFor(state, p2.employeeId);
  const r = resolveChoice(v, state.exitPolicy, contract);
  const steps = routeDues({ route: v.route, lastWageMonthly: fils(0n),
    noticeDays: NOTICE_MIN, noticeServedDays: NOTICE_MIN }).value.steps;
  const warned = data.papers.warnings().filter((w) =>
    w.employeeId === p2.employeeId).length;
  const probation = v.route === "probation";
  const set = (patch: Partial<RouteChoice>): void =>
    p2.onChange({ ...v, ...patch });
  const text = (n: number): string => Number.isNaN(n) ? "" : String(n);
  return (
    <section className={p.section} aria-labelledby="xd-route">
      <h3 id="xd-route" className={p.rowText}>{tr("exitdoc.routeTitle")}</h3>
      <div className={t.form}>
        <label className={t.field}>
          <span>{tr("exitdoc.routeLabel")}</span>
          <select value={v.route} onChange={(e) => set({
            route: e.target.value as ExitRoute })}>
            {EXIT_ROUTES.map((x) => (
              <option key={x} value={x}>{routeWord(tr, x)}</option>))}
          </select>
          <small>{tr("exitdoc.routeHelp")}</small>
        </label>
        <p className={p.note}>{basisWord(tr, v.route)}</p>
        <label className={t.field}>
          <span>{tr("exitdoc.noticePeriod")}</span>
          <input inputMode="numeric" value={probation
            ? String(PROBATION_NOTICE_DAYS) : v.period ?? text(r.period)}
          disabled={probation}
          onChange={(e) => set({ period: e.target.value })} />
          <small>{tr("exitdoc.noticeFrom", { days: contract })}</small>
        </label>
        <ServedBasis served={p2.served} />
        <small>{tr("exitdoc.noticeHelp")}</small>
        {v.route === "resignation" && <Deduction value={v} set={set} />}
        {mayAddNotice(v.route) && <HrNotice value={v} set={set} />}
        {!choiceOk(r, v) && (
          <p className={t.error} role="alert">{tr("exitdoc.noticeBad")}</p>)}
      </div>
      <ContractNotice employeeId={p2.employeeId} />
      <CompanySettings />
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

/**
 * The days served, read-only, with the basis (24cm): worked out from
 * the notice start, the last working date and the attendance record.
 * There is nothing to type here.
 */
function ServedBasis(q: { served: ServedFigures }) {
  const { t: tr } = useLocale();
  const s = q.served;
  const c = s.counts;
  return (
    <div className={t.field} data-testid="notice-served">
      <span>{tr("exitdoc.noticeServed")}</span>
      {!s.derivable ? <p className={p.note}>{tr("exitdoc.servedNone")}</p> : (
        <>
          <p className={p.rowText}>{tr("exitdoc.servedBasis",
            { served: s.served, period: s.period })}</p>
          <small>{tr("exitdoc.servedDetail", { elapsed: s.elapsed,
            worked: c.worked, leave: c.leave, off: c.off,
            absent: c.absent })}</small>
          {c["no-record"] > 0 && (
            <small>{tr("exitdoc.servedNoRecord", { days: c["no-record"],
              from: s.coversFrom ?? "" })}</small>)}
          {s.shortfall > 0 && (
            <small>{tr("exitdoc.servedShort", { days: s.shortfall })}</small>)}
        </>)}
    </div>
  );
}

interface Part {
  value: RouteChoice;
  set(patch: Partial<RouteChoice>): void;
}

/** Resignation: the owed allowance is taken from the settlement unless
 * the company has it off, or HR removes it here with a reason. */
function Deduction(q: Part) {
  const { t: tr } = useLocale();
  const { state } = useDemo();
  const off = !state.exitPolicy.deductOwed;
  return (
    <div className={t.field}>
      <label>
        <input type="checkbox" disabled={off}
          checked={!off && !q.value.deductRemoved}
          onChange={(e) => q.set({ deductRemoved: !e.target.checked })} />
        {" "}{tr("exitdoc.deductCase")}
      </label>
      <small>{off ? tr("exitdoc.deductClientOff")
        : tr("exitdoc.deductCaseHelp")}</small>
      {!off && q.value.deductRemoved && (
        <label className={t.field}>
          <span>{tr("exitdoc.deductReason")}</span>
          <input value={q.value.deductReason}
            onChange={(e) => q.set({ deductReason: e.target.value })} />
        </label>)}
    </div>
  );
}

/** Closure or insolvency: the question stays open with no figure; HR
 * may add days of notice pay by hand, with a reason. */
function HrNotice(q: Part) {
  const { t: tr } = useLocale();
  return (
    <div className={t.field}>
      <span>{tr("exitdoc.hrNoticeTitle")}</span>
      <small>{tr("exitdoc.hrNoticeHelp")}</small>
      <label className={t.field}>
        <span>{tr("exitdoc.hrNoticeDays")}</span>
        <input inputMode="numeric" value={q.value.hrNoticeDays}
          onChange={(e) => q.set({ hrNoticeDays: e.target.value })} />
      </label>
      <label className={t.field}>
        <span>{tr("exitdoc.hrNoticeReason")}</span>
        <input value={q.value.hrNoticeReason}
          onChange={(e) => q.set({ hrNoticeReason: e.target.value })} />
      </label>
    </div>
  );
}
