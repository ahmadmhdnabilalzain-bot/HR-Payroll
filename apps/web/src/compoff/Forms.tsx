import { useState, type ReactNode } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { kindOf, minutesOf } from "./earn";
import { canTake, workOf } from "./source";
import { MAX_VALID, MIN_VALID, stateOf } from "./state";
import { useWords } from "./words";
import s from "./compoff.module.css";

/** The person asks for a day off against their own earned balance. */
export function AskForm(p: { employeeId: string }) {
  const say = useWords();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const today = data.people.asOf;
  /* Nothing is pre-chosen: the day and the length start empty. */
  const [date, setDate] = useState("");
  const [halves, setHalves] = useState(0);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const [tried, setTried] = useState(false);
  const approverId = data.people.person(p.employeeId)?.approverId ?? "";
  const nameOf = (id: string): string => data.people.person(id)?.name.en
    ?? id;
  const { t } = useLocale();
  const chosen = date !== "" && halves > 0;
  const fits = chosen && date >= today && canTake(data, state,
    p.employeeId, date, halves);
  const unset = {
    date: date === "" ? t("fixPick.compDate") : "",
    halves: halves === 0 ? t("fixPick.compLength") : "",
  };
  const beside = (m: string): ReactNode => tried && m !== ""
    ? <p role="alert" className={s.alert}>{m}</p> : null;
  const clash = state.compOff.requests.some((r) => r.employeeId ===
    p.employeeId && r.date === date && ["waiting", "signed"]
    .includes(stateOf(r)));
  return (
    <form className={s.form} aria-label={say("form.title")}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!chosen) {
          setTried(true);
          return;
        }
        const bad = date < today ? "form.past" : clash ? "form.taken"
          : reason.trim().length < 3 ? "form.short"
            : !fits ? "form.noFit" : "";
        setErr(bad);
        if (bad !== "") return;
        dispatch({ type: "co-ask", employeeId: p.employeeId, date, halves,
          reason, approverId, fits, by: personFor(data, state.role),
          on: today });
        toast.show(say("toast.asked", { name: nameOf(approverId) }));
        setReason("");
        setTried(false);
      }}>
      <label className={s.field}>{say("form.date")}
        <input type="date" value={date} min={today}
          aria-invalid={tried && date === "" || undefined}
          onChange={(e) => setDate(e.target.value)} /></label>
      {beside(unset.date)}
      <label className={s.field}>{say("form.length")}
        <select value={halves === 0 ? "" : halves}
          aria-invalid={tried && halves === 0 || undefined}
          onChange={(e) => setHalves(Number(e.target.value))}>
          <option value="" disabled>{t("fixPick.compLength")}</option>
          <option value={2}>{say("form.full")}</option>
          <option value={1}>{say("form.half")}</option>
        </select></label>
      {beside(unset.halves)}
      <label className={s.field}>{say("form.reason")}
        <input value={reason} maxLength={200}
          onChange={(e) => setReason(e.target.value)} /></label>
      {chosen && <p className={s.quiet}>{fits && !clash ? say("form.fits")
        : say("form.noFit")}</p>}
      {err !== "" && <p role="alert" className={s.alert}>{say(err)}</p>}
      <button type="submit" className={`${b.btn} ${b.primary}`}
        aria-disabled={!chosen || undefined}>
        {say("act.send")}</button>
    </form>
  );
}

/** HR adds work on a rest day or holiday from a punch the reader
 * missed. The day must be before today and earn something. */
export function WorkForm() {
  const say = useWords();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const today = data.people.asOf;
  const { t } = useLocale();
  const people = data.people.people().filter((x) => x.leftOn === null);
  const [who, setWho] = useState("");
  const [date, setDate] = useState("");
  const [inTime, setIn] = useState("");
  const [outTime, setOut] = useState("");
  const [err, setErr] = useState("");
  const [tried, setTried] = useState(false);
  /* Nothing is pre-chosen: Send stays off until each field is picked. */
  const unset = {
    who: who === "" ? t("fixPick.workPerson") : "",
    date: date === "" ? t("fixPick.workDate") : "",
    inTime: inTime === "" ? t("fixPick.workIn") : "",
    outTime: outTime === "" ? t("fixPick.workOut") : "",
  };
  const ready = Object.values(unset).every((m) => m === "");
  const beside = (m: string): ReactNode => tried && m !== ""
    ? <p role="alert" className={s.alert}>{m}</p> : null;
  return (
    <form className={s.form} aria-label={say("work.title")} noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) {
          setTried(true);
          return;
        }
        const rest = kindOf(date, data.people.holidayOn(date)) !== null;
        const have = workOf(data, state).some((w) =>
          w.employeeId === who && w.date === date);
        const bad = !rest || date === "" || date > today ||
          minutesOf(inTime, outTime) === 0 ? "work.bad"
          : have ? "work.have" : "";
        setErr(bad);
        if (bad !== "") return;
        dispatch({ type: "co-work", employeeId: who, date, inTime,
          outTime, by: personFor(data, state.role), on: today });
        toast.show(say("toast.added"));
        setDate("");
        setTried(false);
      }}>
      <label className={s.field}>{say("work.person")}
        <select value={who} aria-invalid={tried && who === "" || undefined}
          onChange={(e) => setWho(e.target.value)}>
          <option value="" disabled>{t("fixPick.workPerson")}</option>
          {people.map((x) => <option key={x.id} value={x.id}>
            {x.name.en}</option>)}
        </select></label>
      {beside(unset.who)}
      <label className={s.field}>{say("work.date")}
        <input type="date" value={date} max={today}
          aria-invalid={tried && date === "" || undefined}
          onChange={(e) => setDate(e.target.value)} /></label>
      {beside(unset.date)}
      <label className={s.field}>{say("work.in")}
        <input type="time" value={inTime}
          aria-invalid={tried && inTime === "" || undefined}
          onChange={(e) => setIn(e.target.value)} /></label>
      {beside(unset.inTime)}
      <label className={s.field}>{say("work.out")}
        <input type="time" value={outTime}
          aria-invalid={tried && outTime === "" || undefined}
          onChange={(e) => setOut(e.target.value)} /></label>
      {beside(unset.outTime)}
      {err !== "" && <p role="alert" className={s.alert}>{say(err)}</p>}
      <button type="submit" className={`${b.btn} ${b.secondary}`}
        aria-disabled={!ready || undefined}>
        {say("work.add")}</button>
    </form>
  );
}

/** HR sets how many days a day earned can be taken within. */
export function RuleForm() {
  const say = useWords();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [days, setDays] = useState(String(state.compOff.validDays));
  const [bad, setBad] = useState(false);
  return (
    <form className={s.form} aria-label={say("rule.title")}
      onSubmit={(e) => {
        e.preventDefault();
        const n = Number(days);
        const ok = Number.isInteger(n) && n >= MIN_VALID && n <= MAX_VALID;
        setBad(!ok);
        if (!ok) return;
        dispatch({ type: "co-rule", validDays: n,
          by: personFor(data, state.role), on: data.people.asOf });
        toast.show(say("toast.saved"));
      }}>
      <label className={s.field}>{say("rule.days")}
        <input value={days} inputMode="numeric" dir="ltr"
          onChange={(e) => setDays(e.target.value)} /></label>
      <p className={s.quiet}>{say("rule.note")}</p>
      {bad && <p role="alert" className={s.alert}>{say("rule.bad",
        { min: MIN_VALID, max: MAX_VALID })}</p>}
      <button type="submit" className={`${b.btn} ${b.secondary}`}>
        {say("rule.save")}</button>
    </form>
  );
}
