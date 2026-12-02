import { useState } from "react";
import { formatMonth } from "../i18n/format";
import { hrefOf } from "../demo/route";
import { requestRows } from "../demo/time-off";
import { usePay } from "../pay/load";
import { requestState } from "../pay/derive";
import { DateField } from "../people/DateField";
import { Outside } from "../shell/Outside";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import { AmountInput, NotPayroll, Page, tryAmt } from "./bits";
import {
  addDay,
  capOf,
  firstMonthOf,
  isOpen,
  monthKeyOf,
  whyNotRequest,
} from "./model";
import { idOf } from "./state";
import { useAdv } from "./useAdv";
import { limitLines } from "./limits";
import s from "./leaveadv.module.css";

/**
 * Ask for a leave salary advance: the planned vacation (picked from
 * your own leave, or other dates), the amount and the months to
 * recover it over. The client's limits are shown as they apply to you
 * and checked before it is sent; the rest of the chain checks again.
 */
export function AdvForm() {
  const o = useAdv();
  const { say, data, state, policy, me } = o;
  const pay = usePay();
  const toast = useToast();
  const mask = useMaskText();
  const today = data.payCalendar().asOf;
  const own = requestRows(data, state).filter((r) => r.employeeId === me &&
    r.endDate >= today && (r.state === "booked" || r.state === "waiting"));
  const soon = addDay(today, policy.minNoticeDays);
  const [from, setFrom] = useState(own[0]?.startDate ?? soon);
  const [to, setTo] = useState(own[0]?.endDate ?? soon);
  const [pick, setPick] = useState(own[0]?.id ?? "other");
  const [amount, setAmount] = useState("");
  const [months, setMonths] = useState("1");
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState("");
  if (!o.ask) return <Outside />;
  const basic = pay.people.find((x) => x.id === me)?.basic ?? null;
  const cap = basic === null ? 0 : capOf(policy, Number(basic));
  const nextRun = monthKeyOf(pay.nextRun);
  const openLoan = pay.loans.some((l) => l.employeeId === me &&
    l.status !== "closed") || state.payRequests.some((r) =>
    r.employeeId === me && (r.kind === "loan" || r.kind === "advance") &&
    ["waiting", "agreed"].includes(requestState(state, r)));
  const amt = tryAmt(amount);
  const input = { employeeId: me, from, to, amount: amt ?? 0,
    months: Number(months), reason: reason.trim() };
  const first = firstMonthOf(policy, to, nextRun);
  const send = (): void => {
    const why = amt === null ? "bad-amount" : whyNotRequest(input, policy,
      { today, cap, nextRun, openLoan, openOne: state.leaveAdv.items
        .some((x) => x.employeeId === me && isOpen(x, nextRun)) });
    if (why !== null) {
      setProblem(say(`why.${why}`));
      return;
    }
    const id = idOf(state.leaveAdv.seq);
    o.act({ type: "la-send", input, basic: Number(basic ?? 0n), openLoan,
      nextRun, by: me, on: o.stamp() });
    toast.show(say("toast.sent"));
    location.hash = hrefOf("leaveadv", id);
  };
  return (
    <Page title={say("form.title")} lede={say("form.lede")}>
      <Card as="section" labelledBy="la-lim" pad="md">
        <SectionHeader level={2} id="la-lim" title={say("form.limits")} />
        <ul className={s.list}>
          {limitLines(say, policy, basic === null ? null : cap)
            .map((x) => <li key={x} className={s.item}>{mask(x)}</li>)}
        </ul>
        {basic === null && <p className={s.muted}>{say("form.noPay")}</p>}
      </Card>
      <Card pad="md">
        <form className={s.form} noValidate onSubmit={(e) => {
          e.preventDefault();
          send();
        }}>
          {own.length > 0 && (
            <label className={s.field}>{say("form.leaveOwn")}
              <select value={pick} onChange={(e) => {
                setPick(e.target.value);
                const r = own.find((x) => x.id === e.target.value);
                setFrom(r === undefined ? soon : r.startDate);
                setTo(r === undefined ? soon : r.endDate);
              }}>
                {own.map((r) => <option key={r.id} value={r.id}>
                  {o.day(r.startDate)} - {o.day(r.endDate)}</option>)}
                <option value="other">{say("form.leaveOther")}</option>
              </select></label>)}
          <div className={s.grid2}>
            <div className={s.field}>{say("form.from")}
              <DateField label={say("form.from")} value={from}
                min={today} max="2030-12-31" today={today}
                onChange={(v) => { setFrom(v); setPick("other");
                  if (to < v) setTo(v); }} /></div>
            <div className={s.field}>{say("form.to")}
              <DateField label={say("form.to")} value={to} min={from}
                max="2031-12-31" today={today} onChange={(v) => {
                  setTo(v);
                  setPick("other");
                }} /></div>
          </div>
          <AmountInput label={say("form.amount")} value={amount}
            onChange={setAmount} />
          <label className={s.field}>{say("form.months")}
            <input inputMode="numeric" value={months}
              onChange={(e) => setMonths(e.target.value)} /></label>
          <p className={s.muted}>{say("form.recoverFrom",
            { month: formatMonth(first, o.lang) })}</p>
          <label className={s.field}>{say("form.reason")}
            <textarea value={reason} maxLength={300}
              onChange={(e) => setReason(e.target.value)} /></label>
          {problem !== "" && <p className={s.error} role="alert">{problem}
          </p>}
          <p className={s.muted}><NotPayroll say={say} /></p>
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {say("form.send")}</button>
          </div>
        </form>
      </Card>
    </Page>
  );
}
