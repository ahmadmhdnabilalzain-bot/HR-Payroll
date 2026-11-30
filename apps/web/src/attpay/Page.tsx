import { useMemo, useState } from "react";
import { fils, type ExtraHoursRule, type ShortDayRule }
  from "@payroll/engine";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { payPolicyOf } from "../hrflags/state";
import { formatDayMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { AttRun } from "../payfx/attendance";
import { attendanceExplain } from "../payfx/attendance-explain";
import { loadPayFx, payfxIfLoaded } from "../payfx/load";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { attendanceDaysOf } from "./collect";
import { attPolicyOf, GRACE_MAX } from "./state";
import s from "./attpay.module.css";

const hm = (m: number): string => {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return m === 0 ? "0" : r === 0 ? `${h}h` : `${h}h ${r}m`;
};

/** The run month's attendance effect, from the engine chunk. */
function useAttRun(): AttRun | null {
  const fx = payfxIfLoaded();
  if (fx === null) void loadPayFx();
  const { data, state } = useDemo();
  const policy = attPolicyOf(state);
  const cutoff = payPolicyOf(state).cutoffDay;
  return useMemo(() => fx === null ? null
    : fx.attendance(attendanceDaysOf(data, state), policy, cutoff),
  [fx, data, state.clockEvents, state.shortNotes, state.absences,
    state.requests, state.decided, state.shifts, state.absencePolicy,
    policy.shortDay, policy.graceMinutes, policy.extraHours, cutoff]);
}

/**
 * `#/attpay`: the early-leaving and extra-hours policies (gap 16; owner
 * rulings 24bl, 24ch) and what they change in the run month's payslips.
 * Off by default: a short day and extra hours are flags only. Every
 * figure opens the explain drawer; every save writes an audit line.
 */
export function AttendancePay(_p: ViewProps) {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const now = attPolicyOf(state);
  const [shortDay, setShortDay] = useState<ShortDayRule>(now.shortDay);
  const [grace, setGrace] = useState<string>(String(now.graceMinutes));
  const [extra, setExtra] = useState<ExtraHoursRule>(now.extraHours);
  const run = useAttRun();
  if (state.role !== "hr" && state.role !== "gm") {
    return <p className={s.muted}>{t("attpay.outside")}</p>;
  }
  const may = state.role === "hr" && !state.readOnly;
  const last = state.attPay.at(-1);
  const save = (): void => {
    dispatch({ type: "attpay-policy", by: personFor(data, state.role),
      on: data.people.asOf, shortDay, extraHours: extra,
      graceMinutes: Number(grace) || 0 });
    toast.show(t("attpay.saved"));
  };
  const cutoff = payPolicyOf(state).cutoffDay;
  const day = (iso: string) => formatDayMonth(iso, lang);
  return (
    <div className={s.frame}>
      <PageHead title={t("attpay.title")} lede={t("attpay.lede")} />
      {!may && <p className={s.muted}>{t("attpay.readOnly")}</p>}
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        <fieldset className={s.form}>
          <legend><strong>{t("attpay.shortLegend")}</strong></legend>
          {(["flag", "deduct-minutes"] as const).map((k) => (
            <label key={k} className={s.choice} data-on={shortDay === k}>
              <span><input type="radio" name="short-day" value={k}
                checked={shortDay === k} disabled={!may}
                onChange={() => setShortDay(k)} />{" "}
              <strong>{t(k === "flag" ? "attpay.shortFlag"
                : "attpay.shortDeduct")}</strong></span>
              <span className={s.muted}>{t(k === "flag"
                ? "attpay.shortFlagDoes" : "attpay.shortDeductDoes")}</span>
            </label>))}
          <label className={s.field}>
            <strong>{t("attpay.grace")}</strong>
            <input type="number" min={0} max={GRACE_MAX} step={1}
              inputMode="numeric" value={grace} disabled={!may}
              onChange={(e) => setGrace(e.target.value)} />
            <span className={s.muted}>{t("attpay.graceHelp")}</span>
          </label>
        </fieldset>
        <fieldset className={s.form}>
          <legend><strong>{t("attpay.extraLegend")}</strong></legend>
          {(["flag", "pay"] as const).map((k) => (
            <label key={k} className={s.choice} data-on={extra === k}>
              <span><input type="radio" name="extra-hours" value={k}
                checked={extra === k} disabled={!may}
                onChange={() => setExtra(k)} />{" "}
              <strong>{t(k === "flag" ? "attpay.extraFlag"
                : "attpay.extraPay")}</strong></span>
              <span className={s.muted}>{t(k === "flag"
                ? "attpay.extraFlagDoes" : "attpay.extraPayDoes")}</span>
            </label>))}
        </fieldset>
        {may && <button type="submit" className={`${b.btn} ${b.primary}`}>
          {t("attpay.save")}</button>}
      </form>
      <p className={s.muted}>{last === undefined ? t("attpay.noVersion")
        : t("attpay.version", { n: last.version, on: last.on })}</p>
      {run !== null && (
        <>
          <p className={s.note}>
            {t("attpay.window", { from: day(run.window.from),
              to: day(run.window.to) })}{" "}
            {cutoff === null ? t("attpay.windowNone")
              : t("attpay.windowCut", { to: day(run.window.to) })}{" "}
            <a href={hrefOf("paypolicy")}>{t("attpay.openSettings")}</a>
          </p>
          <Rows run={run} />
        </>
      )}
    </div>
  );
}

function Rows(p: { run: AttRun }) {
  const { t, lang } = useLocale();
  const { data, state } = useDemo();
  const policy = attPolicyOf(state);
  const { run } = p;
  return (
    <section aria-labelledby="attpay-list" data-testid="attpay-list">
      <h2 id="attpay-list" className={s.title}>
        {t("attpay.listTitle", { month: run.month })}</h2>
      {run.rows.length === 0 ? (
        <p className={s.muted}>{t("attpay.listNone")}</p>
      ) : (
        <>
          <div className={s.list}>
            <div className={`${s.row} ${s.head}`} aria-hidden="true">
              <span>{t("attpay.colPerson")}</span>
              <span>{t("attpay.colShort")}</span>
              <span>{t("attpay.colExtra")}</span>
              <span className={s.end}>{t("attpay.colChange")}</span>
            </div>
            {run.rows.map((r) => {
              const name = data.employee(r.employeeId).name;
              const moved = r.netAfter !== r.netBefore;
              return (
                <div key={r.employeeId} className={s.row}
                  data-testid={`attpay-row-${r.employeeId}`}>
                  <a className={s.who}
                    href={hrefOf("people", r.employeeId)}>{name[lang]}</a>
                  <span>{hm(r.plan.shortMinutes)}</span>
                  <span>{hm(r.plan.extraMinutes)}</span>
                  <span className={s.end}>
                    <Explainable explanation={attendanceExplain(r,
                      name.en, policy, run.scope)}>
                      <Money value={fils(r.netAfter - r.netBefore)} size="sm"
                        tween={false} />
                    </Explainable>
                  </span>
                  {!moved && <span className={s.wide}>
                    {t("attpay.flagOnly")}</span>}
                  {r.shortDeferred > 0n && (
                    <span className={s.wide}>{t("attpay.deferred")}{" "}
                      <Money value={r.shortDeferred} size="sm"
                        tween={false} /></span>)}
                </div>
              );
            })}
          </div>
          <dl className={s.sums}>
            <div><dt>{t("attpay.sumBefore")}</dt>
              <dd><Money value={run.netBefore} size="md" tween={false} />
              </dd></div>
            <div><dt>{t("attpay.sumAfter")}</dt>
              <dd><Money value={run.netAfter} size="md" tween={false} />
              </dd></div>
          </dl>
        </>
      )}
    </section>
  );
}
