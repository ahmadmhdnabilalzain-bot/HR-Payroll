import { useState } from "react";
import { dayPolicyOf } from "../absence/classify";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import { PensionSettingsBlock } from "../pension/SettingsBlock";
import type { ViewProps } from "../views";
import { goesInto, monthName } from "./cutoff";
import { NO_ACCOUNT_POLICIES, payPolicyOf, type NoAccountPolicy }
  from "./state";
import s from "./flags.module.css";

const POLICY_WORD: Record<NoAccountPolicy, [MessageKey, MessageKey]> = {
  hold: ["flags.polHold", "flags.polHoldDoes"],
  manual: ["flags.polManual", "flags.polManualDoes"],
  "pay-next-month": ["flags.polNext", "flags.polNextDoes"],
};

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

/**
 * `#/paypolicy`: the company's pay settings (24bk). The payment account
 * policy (`payroll.noAccountPolicy`) and the cut-off day
 * (`payroll.cutoffDay`) are versioned; the attendance and absence
 * numbers are the versioned absence policy, shown here and changed on
 * the Absences page. No computed pay figure is ever edited.
 */
export function PaySettings(_p: ViewProps) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const now = payPolicyOf(state);
  const [policy, setPolicy] = useState<NoAccountPolicy>(
    now.noAccountPolicy);
  const [payUnjust, setPayUnjust] = useState<boolean>(
    now.payUnjustified);
  const [cutoff, setCutoff] = useState<string>(
    now.cutoffDay === null ? "" : String(now.cutoffDay));
  if (state.role !== "hr" && state.role !== "gm") {
    return <p className={s.muted}>{t("flags.outside")}</p>;
  }
  const may = !state.readOnly;
  const p = dayPolicyOf(state);
  const save = (): void => {
    dispatch({ type: "hrf-paypolicy", by: personFor(data, state.role),
      on: data.people.asOf, noAccountPolicy: policy,
      payUnjustified: payUnjust,
      cutoffDay: cutoff === "" ? null : Number(cutoff) });
    toast.show(t("flags.saved"));
  };
  const into = goesInto(data, state);
  const last = state.payPolicy.at(-1);
  return (
    <div className={`${s.form} ${s.frame}`}>
      <PageHead title={t("flags.setTitle")} lede={t("flags.setLede")} />
      <p className={s.goes}>{t("flags.noEdits")}</p>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        <Card pad="md">
          <fieldset className={s.form}>
            <legend><strong>{t("flags.accountPolicy")}</strong></legend>
            <p className={s.muted}>{t("flags.accountPolicyLede")}</p>
            {NO_ACCOUNT_POLICIES.map((k) => (
              <label key={k} className={s.choice} data-on={policy === k}>
                <span><input type="radio" name="no-account" value={k}
                  checked={policy === k} disabled={!may}
                  onChange={() => setPolicy(k)} />{" "}
                <strong>{t(POLICY_WORD[k][0])}</strong></span>
                <span className={s.muted}>{t(POLICY_WORD[k][1])}</span>
              </label>))}
          </fieldset>
        </Card>
        <Card pad="md">
          <fieldset className={s.form}>
            <legend><strong>{t("flags.payTitle")}</strong></legend>
            <label className={s.choice} data-on={payUnjust}>
              <span><input type="checkbox" checked={payUnjust}
                disabled={!may}
                onChange={(e) => setPayUnjust(e.target.checked)} />{" "}
              <strong>{t("flags.payUnjust")}</strong></span>
              <span className={s.muted}>{t("flags.payUnjustHelp")}</span>
            </label>
          </fieldset>
        </Card>
        <Card pad="md">
          <label className={s.field}>
            <strong>{t("flags.cutoffLabel")}</strong>
            <select value={cutoff} disabled={!may}
              onChange={(e) => setCutoff(e.target.value)}>
              <option value="">{t("flags.cutoffNone")}</option>
              {DAYS.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <span className={s.muted}>{t("flags.cutoffHelp")}</span>
          </label>
        </Card>
        <p className={s.note}>{t(into.into === "this" ? "flags.nowThis"
          : "flags.nowNext", { month: monthName(into.month) })}</p>
        {may && <button type="submit"
          className={`${b.btn} ${b.primary}`}>{t("flags.save")}</button>}
      </form>
      <p className={s.hist}>{last === undefined ? t("flags.noVersion")
        : t("flags.version", { n: last.version, on: last.on })}</p>
      <PensionSettingsBlock />
      <Card as="section" labelledBy="att-title" pad="md" container>
        <SectionHeader level={2} id="att-title"
          title={t("flags.attTitle")} />
        <div className={s.tiles}>
          <StatTile flat label={t("flags.attStd")}
            value={`${p.standardMinutes / 60} h`} />
          <StatTile flat label={t("flags.attBreak")}
            value={`${p.breakMinutes} min`} />
          <StatTile flat label={t("flags.attHalf")}
            value={`${p.halfDayMinutes / 60} h`} />
          <StatTile flat label={t("flags.attHalfMin")}
            value={`${p.halfMinMinutes / 60} h`} />
          <StatTile flat label={t("flags.attUnjust")}
            value={p.unjustifiedDays} />
        </div>
        <p className={s.muted}>{t("flags.attNote")}</p>
        <p><a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("absence", "balances")}>
          {t("flags.attChange")}</a></p>
      </Card>
    </div>
  );
}
