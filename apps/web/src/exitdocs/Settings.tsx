import { useState } from "react";
import { NOTICE_MAX_DAYS, NOTICE_MIN_DAYS, noticeDaysAllowed }
  from "@payroll/engine";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import p from "../pay/pay.module.css";
import b from "../ui/button.module.css";
import t from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { days } from "./model";
import { DIVISOR_MAX, DIVISOR_MIN } from "./state";

/**
 * HR's two settings for settlement documents (owner 24ck). The company
 * default notice period, the wage month and the switch for taking an
 * owed allowance are per client; a person's contract may hold its own
 * notice. Each change is a step in the audit trail (days only, no
 * amount) and is checked again by the reducer: Art 43(1) allows 30 to
 * 90 days.
 */
export function CompanySettings() {
  const { t: tr } = useLocale();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const pol = state.exitPolicy;
  const [notice, setNotice] = useState(String(pol.noticeDays));
  const [divisor, setDivisor] = useState(String(pol.dailyDivisor));
  const [error, setError] = useState<string | null>(null);
  const save = (): void => {
    const n = days(notice);
    const v = days(divisor);
    if (!noticeDaysAllowed(n)) return setError(tr("exitdoc.setNoticeBad"));
    if (Number.isNaN(v) || v < DIVISOR_MIN || v > DIVISOR_MAX) {
      return setError(tr("exitdoc.setDivisorBad"));
    }
    setError(null);
    dispatch({ type: "exit-policy-set", patch: { noticeDays: n,
      dailyDivisor: v } });
    toast.show(tr("exitdoc.setSaved"));
  };
  return (
    <details className={p.section}>
      <summary>{tr("exitdoc.setTitle")}</summary>
      <div className={t.form}>
        <p className={p.note}>{tr("exitdoc.setHelp")}</p>
        <label className={t.field}>
          <span>{tr("exitdoc.setNotice")}</span>
          <input inputMode="numeric" value={notice}
            onChange={(e) => { setNotice(e.target.value); setError(null); }}
          />
          <small>{tr("exitdoc.setNoticeHelp", { min: NOTICE_MIN_DAYS,
            max: NOTICE_MAX_DAYS })}</small>
        </label>
        <label className={t.field}>
          <span>{tr("exitdoc.setDivisor")}</span>
          <input inputMode="numeric" value={divisor}
            onChange={(e) => { setDivisor(e.target.value);
              setError(null); }} />
          <small>{tr("exitdoc.setDivisorHelp")}</small>
        </label>
        <label>
          <input type="checkbox" checked={pol.deductOwed}
            onChange={(e) => dispatch({ type: "exit-policy-set",
              patch: { deductOwed: e.target.checked } })} />{" "}
          {tr("exitdoc.setDeduct")}
        </label>
        <p className={p.note}>{tr("exitdoc.setDeductHelp")}</p>
        {error !== null && <p className={t.error} role="alert">{error}</p>}
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={save}>{tr("exitdoc.setSave")}</button>
      </div>
    </details>
  );
}

/** One person's contract notice: saved for them, or the default again. */
export function ContractNotice(q: { employeeId: string }) {
  const { t: tr } = useLocale();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const own = state.noticeOverrides[q.employeeId];
  const [text, setText] = useState(String(own ?? state.exitPolicy
    .noticeDays));
  const [error, setError] = useState<string | null>(null);
  return (
    <details className={p.section}>
      <summary>{tr("exitdoc.contractTitle")}</summary>
      <div className={t.form}>
        <p className={p.note}>{own === undefined
          ? tr("exitdoc.contractDefault", { days: state.exitPolicy
            .noticeDays })
          : tr("exitdoc.contractOwn", { days: own })}</p>
        <label className={t.field}>
          <span>{tr("exitdoc.contractLabel")}</span>
          <input inputMode="numeric" value={text}
            onChange={(e) => { setText(e.target.value); setError(null); }}
          />
        </label>
        {error !== null && <p className={t.error} role="alert">{error}</p>}
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            const n = days(text);
            if (!noticeDaysAllowed(n)) {
              return setError(tr("exitdoc.setNoticeBad"));
            }
            dispatch({ type: "exit-notice-set", employeeId: q.employeeId,
              days: n });
            toast.show(tr("exitdoc.contractSaved"));
          }}>{tr("exitdoc.contractSave")}</button>
        {own !== undefined && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => {
              dispatch({ type: "exit-notice-set",
                employeeId: q.employeeId, days: null });
              setText(String(state.exitPolicy.noticeDays));
              toast.show(tr("exitdoc.contractCleared"));
            }}>{tr("exitdoc.contractClear")}</button>)}
      </div>
    </details>
  );
}
