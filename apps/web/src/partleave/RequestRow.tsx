import { type Fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { canSeePay, personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { StatusPill, type StatusTone } from "../ui/templates";
import { balanceExplain, daysExplain, payExplain } from "./explain";
import { annualLeftMilli, effectOf, payEffectOf }
  from "./model";
import { type PartRequest, type PartStatus } from "./state";
import { daysText, timeText, useWords } from "./words";
import s from "./partleave.module.css";
import { basicOfCompany } from "../desk/bonus/basic";

const TONE: Record<PartStatus, StatusTone> = { raised: "warn",
  "signed-off": "warn", booked: "ok", declined: "stop",
  withdrawn: "neutral" };

/** One part-day request: what, when, who, the figures with their
 * explain drawers, and the actions this seat may take on it. */
export function RequestRow(p: { r: PartRequest }) {
  const { r } = p;
  const { lang } = useLocale();
  const say = useWords();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const on = data.people.asOf;
  const name = (id: string): string => data.employee(id).name[lang];
  const left = r.leaveType === "annual" ? annualLeftMilli(data, state,
    r.employeeId) : null;
  const fx = effectOf(r, left);
  const pay = canSeePay(data, state, r.employeeId) ? payEffectOf(r)
    : null;
  const basic = basicOfCompany(r.employeeId);
  const act = (type: "pl-signoff" | "pl-book" | "pl-withdraw",
    word: "signoff" | "book" | "withdraw"): void => {
    dispatch({ type, id: r.id, by: me, on });
    toast.show(say(`toast.${word}`));
  };
  // A decline is given with its reason, from the sheet.
  const decline = (reason: string): void => {
    dispatch({ type: "pl-decline", id: r.id, by: me, on, reason });
    toast.show(say("toast.decline"));
  };
  const canSign = r.status === "raised" && r.employeeId !== me &&
    state.role !== "employee";
  const canBook = r.status === "signed-off" && state.role === "hr" &&
    r.employeeId !== me;
  const canDecline = (canSign || canBook) && r.employeeId !== me;
  const canWithdraw = r.employeeId === me && (r.status === "raised" ||
    r.status === "signed-off");
  const window = r.kind === "hours" && r.from !== null && r.to !== null
    ? `${clock(r.from)} - ${clock(r.to)}` : say(`kind.${r.kind}`);
  return (
    <li className={s.item} data-testid="partleave-row" data-id={r.id}
      data-status={r.status}>
      <div className={s.line}>
        <span className={s.name}>{name(r.employeeId)}</span>
        <span>{say("list.type", { kind: window, date: r.date,
          type: say(`type.${r.leaveType}`) })}</span>
        <StatusPill tone={TONE[r.status]}>
          {say(`status.${r.status}`)}</StatusPill>
      </div>
      <div className={s.line}>
        <span>{timeText(say, r.minutes)}</span>
        <Explainable explanation={daysExplain(say, name(r.employeeId), r,
          fx.milliDays)}>
          <span>{say("unit.days", { n: daysText(fx.milliDays) })}</span>
        </Explainable>
        {r.leaveType === "annual" && (
          <Explainable explanation={balanceExplain(say,
            name(r.employeeId), r, fx.milliDays, left)}>
            <span>{say("prev.annual", { days:
              daysText(fx.milliDays) })}</span>
          </Explainable>)}
        {pay !== null && basic !== null && (
          <Explainable explanation={payExplain(say, name(r.employeeId),
            r, basic as Fils, pay)}>
            <Money value={pay} size="sm" tween={false} />
          </Explainable>)}
      </div>
      <p className={s.muted}>{say("stamp.raised", {
        name: name(r.raised.by), date: r.raised.on })}
      {r.signedOff !== null && ` ${say("stamp.signed", {
        name: name(r.signedOff.by), date: r.signedOff.on })}`}
      {r.booked !== null && ` ${say("stamp.booked", {
        name: name(r.booked.by), date: r.booked.on })}`}
      {r.declined !== null && ` ${say("stamp.declined", {
        name: name(r.declined.by), date: r.declined.on })}`}
      {r.withdrawn !== null && ` ${say("stamp.withdrawn", {
        date: r.withdrawn.on })}`}</p>
      <DeclineReason reason={r.declined?.reason ?? null} />
      {!state.readOnly && (
        <div className={s.stack}>
          {canSign && <button type="button"
            className={`${b.btn} ${b.primary}`}
            onClick={() => act("pl-signoff", "signoff")}>
            {say("act.signoff")}</button>}
          {canBook && <button type="button"
            className={`${b.btn} ${b.primary}`}
            onClick={() => act("pl-book", "book")}>
            {say("act.book")}</button>}
          {canDecline && <DeclineControl label={say("act.decline")}
            title={say("act.declineTitle")}
            submitLabel={say("act.declineSubmit")}
            className={`${b.btn} ${b.secondary}`}
            onDecline={decline} />}
          {canWithdraw && <button type="button"
            className={`${b.btn} ${b.quiet}`}
            onClick={() => act("pl-withdraw", "withdraw")}>
            {say("act.withdraw")}</button>}
        </div>)}
    </li>
  );
}

/** Minutes after midnight as 08:30. */
export const clock = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:` +
  String(m % 60).padStart(2, "0");
