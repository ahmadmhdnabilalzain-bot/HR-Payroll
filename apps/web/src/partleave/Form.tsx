import type { Fils, PartleaveKind } from "@payroll/engine";
import { useState, type ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { Explainable } from "../components/explain";
import { basicOfCompany } from "../desk/bonus/basic";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { balanceExplain, daysExplain, payExplain } from "./explain";
import { annualLeftMilli, checkDraft, effectOf, payEffectOf }
  from "./model";
import { partSettingOf, type PartLeaveType } from "./state";
import { daysText, timeText, useWords } from "./words";
import s from "./partleave.module.css";

const toMin = (v: string): number | null => {
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  return m === null ? null : Number(m[1]) * 60 + Number(m[2]);
};

/** The person's form: which day, which part, which leave type, with
 * the effect shown before anything is sent. */
export function PartForm() {
  const say = useWords();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const set = partSettingOf(state);
  const { t } = useLocale();
  /* Nothing is pre-chosen: the day, the part and (for hours) both times
   * start empty, and Send waits until each one is picked. */
  const [date, setDate] = useState("");
  const [kind, setKind] = useState<PartleaveKind | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [type, setType] = useState<PartLeaveType>("annual");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const kinds: PartleaveKind[] = set.hoursAllowed
    ? ["half-am", "half-pm", "hours"] : ["half-am", "half-pm"];
  const kindPicked = kind !== "" && kinds.includes(kind);
  const k = kindPicked ? kind : "half-am";
  const unset = {
    date: date === "" ? t("fixPick.partDate") : "",
    kind: kindPicked ? "" : t("fixPick.partKind"),
    from: k === "hours" && from === "" ? t("fixPick.partFrom") : "",
    to: k === "hours" && to === "" ? t("fixPick.partTo") : "",
  };
  const chosen = Object.values(unset).every((m) => m === "");
  const beside = (m: string): ReactNode => tried && m !== ""
    ? <p className={s.refuse} role="alert">{m}</p> : null;
  const draft = { employeeId: me, date: date || data.people.asOf, kind: k,
    from: k === "hours" ? toMin(from) : null,
    to: k === "hours" ? toMin(to) : null, leaveType: type };
  const c = checkDraft(data, state, draft);
  const left = type === "annual" ? annualLeftMilli(data, state, me) : null;
  const row = { id: "draft", minutes: c.minutes, standard: c.ctx.standard };
  const fx = effectOf(row, left);
  const basic = basicOfCompany(me);
  const pay = type === "unpaid" && c.minutes > 0 && basic !== null
    ? payEffectOf({ ...row, employeeId: me, leaveType: "unpaid" })
    : null;
  const name = data.employee(me).name.en;
  return (
    <form className={s.form} data-testid="partleave-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!chosen || !c.ok) {
          setTried(true);
          return;
        }
        dispatch({ type: "pl-raise", employeeId: me, date, kind: k,
          from: draft.from, to: draft.to, leaveType: type, reason,
          ctx: c.ctx, by: me, on: data.people.asOf });
        toast.show(say("form.sent"));
        setReason("");
      }}>
      <h2 className={s.panelTitle}>{say("form.title")}</h2>
      <label>{say("form.date")}
        <input type="date" value={date} min={data.people.asOf}
          placeholder={t("fixPick.partDate")}
          onChange={(e) => setDate(e.target.value)} /></label>
      {beside(unset.date)}
      <fieldset className={s.form}>
        <legend><strong>{say("form.kind")}</strong></legend>
        {kinds.map((x) => (
          <label key={x} className={s.choice} data-on={k === x}>
            <span><input type="radio" name="pl-kind" value={x}
              checked={kindPicked && k === x}
              onChange={() => setKind(x)} />{" "}
            {say(`kind.${x}`)}</span>
          </label>))}
      </fieldset>
      {beside(unset.kind)}
      {k === "hours" && (<>
        <label>{say("form.from")}
          <input type="time" value={from}
            onChange={(e) => setFrom(e.target.value)} /></label>
        {beside(unset.from)}
        <label>{say("form.to")}
          <input type="time" value={to}
            onChange={(e) => setTo(e.target.value)} /></label>
        {beside(unset.to)}</>)}
      <label>{say("form.type")}
        <select value={type} onChange={(e) =>
          setType(e.target.value as PartLeaveType)}>
          <option value="annual">{say("type.annual")}</option>
          <option value="unpaid">{say("type.unpaid")}</option>
        </select></label>
      <label>{say("form.reason")}
        <textarea rows={2} value={reason} maxLength={200}
          onChange={(e) => setReason(e.target.value)} /></label>
      {chosen && c.minutes > 0 && (
        <div className={s.note} data-testid="partleave-preview">
          <Explainable explanation={daysExplain(say, name, row,
            fx.milliDays)}>
            <span>{say("prev.off", { time: timeText(say, c.minutes),
              days: daysText(fx.milliDays),
              std: timeText(say, c.ctx.standard) })}</span>
          </Explainable>
          {type === "annual" && (
            <p><Explainable explanation={balanceExplain(say, name, row,
              fx.milliDays, left)}>
              <span>{say("prev.annual", { days:
                daysText(fx.milliDays) })}</span>
            </Explainable>
            {left !== null && ` ${say(fx.enough ? "prev.left"
              : "prev.short", { days: daysText(fx.leftMilli ?? 0) })}`}
            </p>)}
          {type === "unpaid" && <p>{say("prev.unpaid")}</p>}
          {pay !== null && basic !== null && (
            <p>{say("prev.payCut")}{" "}
              <Explainable explanation={payExplain(say, name, row,
                basic as Fils, pay)}>
                <Money value={pay} size="sm" tween={false} />
              </Explainable></p>)}
        </div>)}
      {chosen && !c.ok && c.reason !== null && (
        <p className={s.refuse} role="status">
          {say(`refuse.${c.reason}`, { min: timeText(say,
            set.minMinutes) })}</p>)}
      <button type="submit" className={`${b.btn} ${b.primary}`}
        aria-disabled={!chosen || !c.ok || undefined}>{say("form.send")}
      </button>
    </form>
  );
}
