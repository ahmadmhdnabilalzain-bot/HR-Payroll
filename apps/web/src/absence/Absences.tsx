import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { leaveIds, personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Outside } from "../shell/Outside";
import { Guide, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import type { ViewProps } from "../views";
import { mayRecord } from "./actions";
import { Balances } from "./Balances";
import { Bradford } from "./Bradford";
import { PersonAbsence, RecordList } from "./Person";
import { proofStateOf } from "./rules";
import { UnexplainedPanel } from "./Unexplained";
import s from "./absence.module.css";

function Settings() {
  const { t } = useLocale();
  const { state, dispatch } = useDemo();
  const set = state.absenceSettings;
  const [base, setBase] = useState(set.callsBaseUrl);
  const [cutoff, setCutoff] = useState(set.cutoff);
  const provider = set.callsProvider ?? "off";
  return (
    <Card as="section" labelledBy="set-title" pad="md" container>
      <SectionHeader id="set-title" title={t("absence.settingsTitle")} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        dispatch({ type: "absence-settings", settings: {
          cutoff, callsBaseUrl: base.trim() } });
      }}>
        <label className={s.field}>{t("absence.cutoffLabel")}
          <input type="time" value={cutoff}
            onChange={(e) => setCutoff(e.target.value)} /></label>
        <label className={s.field}>{t("absence.callsLabel")}
          <select value={provider} onChange={(e) => dispatch({
            type: "absence-settings", settings: { callsProvider:
              e.target.value === "meeting-link" ? "meeting-link"
                : "off" } })}>
            <option value="off">{t("absence.callsOff")}</option>
            <option value="meeting-link">{t("absence.callsLink")}
            </option>
          </select></label>
        <label className={s.field}>{t("absence.callsBase")}
          <input type="url" value={base} placeholder="https://"
            onChange={(e) => setBase(e.target.value)} /></label>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {t("absence.save")}</button>
      </form>
      <p className={s.quiet}>{t("absence.callsNote")}</p>
    </Card>
  );
}

function Overview() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const ids = new Set(leaveIds(data, state));
  const all = state.absences.filter((r) => ids.has(r.employeeId));
  const awaited = all.filter((r) => !r.voided &&
    proofStateOf(r) === "awaited");
  return (
    <div className={tp.page}>
      <PageHead title={t("absence.title")} lede={t("absence.lede")}
        actions={(
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("absence", "balances")}>
            {t("absence.balancesTitle")}</a>)} />
      <UnexplainedPanel />
      {all.length > 0 && (<Card as="section" labelledBy="await-title"
        pad="md" container>
        <SectionHeader id="await-title"
          title={`${t("absence.awaitedTitle")} (${awaited.length})`} />
        <p className={s.lede}>{t("absence.awaitedLede")}</p>
        {awaited.length === 0 ? <p className={s.quiet}>
          {t("absence.awaitedNone")}</p> : (
          <RecordList records={awaited} />)}
      </Card>)}
      <Card as="section" labelledBy="all-title" pad="md" container>
        <SectionHeader id="all-title"
          title={`${t("absence.recordsTitle")} (${all.length})`} />
        {all.length === 0 ? (
          <Guide title={t("absence.gT")} why={t("absence.gW")}
            steps={[t("absence.g1"), t("absence.g2"), t("absence.g3")]} />
        ) : <RecordList records={all} />}
      </Card>
      {mayRecord(state) && <Settings />}
    </div>
  );
}

/** `#/absence`, `#/absence/balances`, `#/absence/person/<id>`. IT sees
 * nothing here (no pay, no medical papers); a person sees their own. */
export function Absences(p: ViewProps) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  if (state.role === "it") return <Outside />;
  const [screen, id] = p.rest;
  const me = personFor(data, state.role);
  if (screen === "person") return <PersonAbsence employeeId={id ?? me} />;
  if (state.role === "employee") return <PersonAbsence employeeId={me} />;
  if (screen === "balances") return <Balances />;
  if (screen === "bradford") return <Bradford />;
  return <Overview />;
}
