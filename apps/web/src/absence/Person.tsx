import { useState, type ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { leaveIds, personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Empty, PageHead } from "../ui/templates";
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
  /* Nothing is pre-chosen: the kind and both dates start empty. */
  const [kind, setKind] = useState<AbsenceKind | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const female = data.people.person(p.employeeId)?.gender === "female";
  const chosen = kind !== "" && from !== "" && to !== "";
  const days = chosen ? spanDays(kind, from, to, state) : 0;
  const unset = {
    kind: kind === "" ? t("fixPick.absKind") : "",
    from: from === "" ? t("fixPick.absFrom") : "",
    to: to === "" ? t("fixPick.absUntil") : "",
    reason: kind === "unauthorised" && reason.trim() === ""
      ? t("fixPick.absReason") : "",
  };
  const bad = !chosen || days < 1 || unset.reason !== "";
  const beside = (m: string): ReactNode => tried && m !== ""
    ? <p className={s.quiet} role="alert">{m}</p> : null;
  return (
    <form className={s.form} noValidate onSubmit={(e) => {
      e.preventDefault();
      if (bad) {
        setTried(true);
        return;
      }
      dispatch({ type: "absence-record", draft: recordDraft(data, state,
        { employeeId: p.employeeId, kind: kind as AbsenceKind,
          startDate: from, endDate: to,
          reason, fromNoShow: false }) });
      toast.show(t("absence.saved", { name:
        data.people.person(p.employeeId)?.name.en ?? "" }));
      setReason("");
      setTried(false);
    }}>
      <label className={s.field}>{t("absence.kind")}
        <select value={kind} onChange={(e) =>
          setKind(e.target.value as AbsenceKind)}>
          <option value="" disabled>{t("fixPick.absKind")}</option>
          {KINDS.filter((k) => k !== "maternity" || female).map((k) => (
            <option key={k} value={k}>{KIND_WORD[k]}</option>))}
        </select></label>
      {beside(unset.kind)}
      <label className={s.field}>{t("absence.from")}
        <input type="date" value={from} onChange={(e) => {
          setFrom(e.target.value);
          if (to !== "" && to < e.target.value) setTo(e.target.value);
        }} /></label>
      {beside(unset.from)}
      <label className={s.field}>{t("absence.until")}
        <input type="date" value={to} min={from}
          onChange={(e) => setTo(e.target.value)} /></label>
      {beside(unset.to)}
      <label className={s.field}>{t("absence.reason")}
        <input value={reason} required={kind === "unauthorised"}
          onChange={(e) => setReason(e.target.value)} /></label>
      {beside(unset.reason)}
      <p className={s.quiet} role="status">
        {t("absence.daysTaken", { count: days })}</p>
      <button type="submit" aria-disabled={bad || undefined}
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
    <div className={s.page}>
      <PageHead title={person.name.en} lede={t("absence.personLede")}
        actions={<FlagsFor employeeId={p.employeeId} />}
        back={{ label: t("absence.title"), href: hrefOf("absence") }} />
      <BalanceTable employeeId={p.employeeId} />
      <BradfordCard employeeId={p.employeeId} name={person.name.en} />
      <section className={s.block} aria-labelledby="rec-title">
        <h2 id="rec-title" className={s.title}>
          {t("absence.recordsTitle")}</h2>
        <RecordList records={records} />
      </section>
      {mayRecord(state) && (
        <section className={s.block} aria-labelledby="new-title">
          <h2 id="new-title" className={s.title}>
            {t("absence.recordNew")}</h2>
          <RecordForm employeeId={p.employeeId} />
        </section>)}
      {me === p.employeeId && <p className={s.quiet}>
        {t("absence.privacy")}</p>}
    </div>
  );
}
