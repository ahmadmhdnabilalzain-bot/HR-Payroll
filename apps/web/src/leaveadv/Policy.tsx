import { useState } from "react";
import { CHAIN_IDS, isChainId } from "../payrun/flow/chain";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, AmountInput, tryAmt } from "./bits";
import { RECOVERY_STARTS, whyNotPolicy, type AdvPolicy, type RecoveryStart }
  from "./model";
import { useAdv } from "./useAdv";
import s from "./leaveadv.module.css";

const fmt = (n: number): string => n === 0 ? "0"
  : (n / 100).toFixed(2).replace(/\.00$/, "");

/**
 * The client's limits for a leave salary advance: who signs it off,
 * the most to ask for, the notice, the months to recover it over and
 * when recovery starts. HR and the General Manager read them, the
 * General Manager changes them, each change is audited. A request
 * already sent keeps what it was sent under.
 */
export function AdvPolicyPanel() {
  const o = useAdv();
  const { say, policy: p, seat } = o;
  const toast = useToast();
  const gm = seat === "gm";
  const [chain, setChain] = useState<string>(p.chain);
  const [pct, setPct] = useState(String(p.maxPctBasic));
  const [amount, setAmount] = useState(fmt(p.maxAmount));
  const [notice, setNotice] = useState(String(p.minNoticeDays));
  const [months, setMonths] = useState(String(p.maxRecoveryMonths));
  const [recovery, setRecovery] = useState<string>(p.recovery);
  const [loan, setLoan] = useState(p.blockIfLoan);
  const cap = tryAmt(amount === "" ? "0" : amount);
  const next: AdvPolicy | null = cap === null || !isChainId(chain) ||
    !RECOVERY_STARTS.includes(recovery as RecoveryStart) ? null
    : { chain, maxPctBasic: Number(pct), maxAmount: cap,
      minNoticeDays: Number(notice), maxRecoveryMonths: Number(months),
      recovery: recovery as RecoveryStart, blockIfLoan: loan };
  const bad = next === null ? "bad-amount" : whyNotPolicy(next);
  const last = o.state.leaveAdv.log.at(-1);
  return (
    <Card as="section" labelledBy="la-pol" pad="md">
      <SectionHeader level={2} id="la-pol" title={say("pol.title")}
        sub={say("pol.sub")} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        if (next === null || bad !== null) return;
        o.act({ type: "la-policy", policy: next, by: o.me,
          on: o.stamp() });
        toast.show(say("pol.saved"));
      }}>
        <label className={s.field}>{say("pol.chain")}
          <select value={chain} disabled={!gm}
            onChange={(e) => setChain(e.target.value)}>
            {CHAIN_IDS.map((c) => (
              <option key={c} value={c}>{say(`chain.${c}`)}</option>))}
          </select></label>
        <label className={s.field}>{say("pol.pct")}
          <input inputMode="numeric" value={pct} readOnly={!gm}
            onChange={(e) => setPct(e.target.value)} /></label>
        {gm ? <AmountInput label={say("pol.amount")} value={amount}
          onChange={setAmount} /> : (
          <p className={s.field}>{say("pol.amount")}{" "}
            <Amt n={p.maxAmount} /></p>)}
        <label className={s.field}>{say("pol.notice")}
          <input inputMode="numeric" value={notice} readOnly={!gm}
            onChange={(e) => setNotice(e.target.value)} /></label>
        <label className={s.field}>{say("pol.months")}
          <input inputMode="numeric" value={months} readOnly={!gm}
            onChange={(e) => setMonths(e.target.value)} /></label>
        <label className={s.field}>{say("pol.recovery")}
          <select value={recovery} disabled={!gm}
            onChange={(e) => setRecovery(e.target.value)}>
            <option value="after-return">{say("pol.afterReturn")}</option>
            <option value="next-run">{say("pol.nextRun")}</option>
          </select></label>
        <label className={s.field}>
          <span><input type="checkbox" checked={loan} disabled={!gm}
            onChange={(e) => setLoan(e.target.checked)} />{" "}
          {say("pol.loan")}</span></label>
        <p className={s.muted}>{say("pol.off")}</p>
        {bad !== null && gm && <p className={s.error} role="alert">
          {say(`pw.${bad}`)}</p>}
        {gm ? (
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={bad !== null}>{say("pol.save")}</button>
          </div>) : <p className={s.muted}>{say("pol.gmOnly")}</p>}
        {last !== undefined && <p className={s.muted}>{say("pol.log",
          { name: o.who(last.by), date: o.day(last.on) })}</p>}
      </form>
    </Card>
  );
}
