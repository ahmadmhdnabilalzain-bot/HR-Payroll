import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { leaveIds, personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Empty, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { mayRecord, recordDraft } from "./actions";
import { BalanceTable } from "./Balances";
import { BradfordCard } from "./BradfordCard";
import { FlagsFor } from "../hrflags/RedFlag";
import { Justify } from "./Justify";
import { ProofLine } from "./Proof";
import { KIND_WORD, spanDays } from "./rules";
import type { AbsenceKind, AbsenceRecord } from "./state";
import { Outside } from "../shell/Outside";
import s from "./absence.module.css";

const KINDS: readonly AbsenceKind[] = ["sick", "maternity", "parental",
  "bereavement", "study", "annual", "unpaid", "unauthorised"];

/** The records of one person with the proof state of each. A manager or
 * the General manager read the state and never the reason or the file. */
export function RecordList(p: { records: readonly AbsenceRecord[] }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const me = personFor(data, state.role);
  if (p.records.length === 0) {
    return <Empty compact title={t("absence.recordsNone")} />;
  }
  return (
    <ul className={s.list}>
      {p.records.map((r) => {
        const own = state.role === "hr" || r.employeeId === me;
        return (
          <li key={r.id} className={s.item} data-voided={r.voided}>
            <span className={s.who}>{KIND_WORD[r.kind]}</span>
            <span>{r.startDate === r.endDate ? r.startDate
              : `${r.startDate} - ${r.endDate}`}
            {" "}({t("absence.days", { count: r.days })})</span>
            {own && r.reason !== "" && <span className={s.quiet}>
              {r.reason}</span>}
            {r.voided ? <span className={s.quiet}>
              {t("absence.takenBack")}</span> : <ProofLine record={r} />}
            {own && <Justify record={r} />}
            {mayRecord(state) && !r.voided && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => dispatch({ type: "absence-void",
                  id: r.id })}>{t("absence.takeBack")}</button>)}
          </li>);
      })}
    </ul>
  );
}

function RecordForm(p: { employeeId: string }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const today = data.people.asOf;
  const [kind, setKind] = useState<AbsenceKind>("sick");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [reason, setReason] = useState("");
  const female = data.people.person(p.employeeId)?.gender === "female";
  const days = spanDays(kind, from, to, state);
  const bad = days < 1 || (kind === "unauthorised" && reason.trim() === "");
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (bad) return;
      dispatch({ type: "absence-record", draft: recordDraft(data, state,
        { employeeId: p.employeeId, kind, startDate: from, endDate: to,
          reason, fromNoShow: false }) });
      toast.show(t("absence.saved", { name:
        data.people.person(p.employeeId)?.name.en ?? "" }));
      setReason("");
    }}>
      <label className={s.field}>{t("absence.kind")}
        <select value={kind} onChange={(e) =>
          setKind(e.target.value as AbsenceKind)}>
          {KINDS.filter((k) => k !== "maternity" || female).map((k) => (
            <option key={k} value={k}>{KIND_WORD[k]}</option>))}
        </select></label>
      <label className={s.field}>{t("absence.from")}
        <input type="date" value={from} onChange={(e) => {
          setFrom(e.target.value);
          if (to < e.target.value) setTo(e.target.value);
        }} /></label>
      <label className={s.field}>{t("absence.until")}
        <input type="date" value={to} min={from}
          onChange={(e) => setTo(e.target.value)} /></label>
      <label className={s.field}>{t("absence.reason")}
        <input value={reason} required={kind === "unauthorised"}
          onChange={(e) => setReason(e.target.value)} /></label>
      <p className={s.quiet} role="status">
        {t("absence.daysTaken", { count: days })}</p>
      <button type="submit" disabled={bad}
        className={`${b.btn} ${b.primary}`}>
        {t("absence.saveRecord")}</button>
    </form>
  );
}

/** `#/absence/person/<id>`: balances, records and proof of one person.
 * HR records leave here; the person adds proof to their own records. */
export function PersonAbsence(p: { employeeId: string }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const person = data.people.person(p.employeeId);
  const me = personFor(data, state.role);
  const may = leaveIds(data, state).includes(p.employeeId) &&
    state.role !== "it";
  if (person === null || !may) return <Outside />;
  const records = state.absences.filter((r) =>
    r.employeeId === p.employeeId);
  return (
    <div className={tp.page}>
      <PageHead title={person.name.en} lede={t("absence.personLede")}
        actions={<FlagsFor employeeId={p.employeeId} />}
        back={{ label: t("absence.title"), href: hrefOf("absence") }} />
      <BalanceTable employeeId={p.employeeId} />
      <BradfordCard employeeId={p.employeeId} name={person.name.en} />
      <Card as="section" labelledBy="rec-title" pad="md" container>
        <SectionHeader id="rec-title" title={t("absence.recordsTitle")} />
        <RecordList records={records} />
      </Card>
      {mayRecord(state) && (
        <Card as="section" labelledBy="new-title" pad="md" container>
          <SectionHeader id="new-title" title={t("absence.recordNew")} />
          <RecordForm employeeId={p.employeeId} />
        </Card>)}
      {me === p.employeeId && <p className={s.quiet}>
        {t("absence.privacy")}</p>}
    </div>
  );
}
