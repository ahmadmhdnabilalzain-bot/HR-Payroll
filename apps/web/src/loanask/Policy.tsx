import { useState } from "react";
import { CHAIN_IDS, isChainId } from "../payrun/flow/chain";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Amt, AmountInput, tryAmt } from "./bits";
import { whyNotPolicy, type LoanPolicy } from "./model";
import { useLoan } from "./useLoan";
import s from "./loanask.module.css";

const fmt = (n: number): string => n === 0 ? "0"
  : (n / 100).toFixed(2).replace(/\.00$/, "");

/**
 * The company's loan limits: who signs a request off, the share of the
 * accrued gratuity, the fixed most and the months to repay. HR and the
 * Finance seat read them, the General Manager changes them, each change
 * is audited. Status: company policy, never a legal figure.
 */
export function LoanPolicyPanel() {
  const o = useLoan();
  const { say, policy: p, seat } = o;
  const toast = useToast();
  const gm = seat === "gm";
  const [chain, setChain] = useState<string>(p.chain);
  const [pct, setPct] = useState(String(p.pctOfGratuity));
  const [amount, setAmount] = useState(fmt(p.maxAmount));
  const [months, setMonths] = useState(String(p.maxMonths));
  const [loan, setLoan] = useState(p.blockIfLoan);
  const cap = tryAmt(amount === "" ? "0" : amount);
  const next: LoanPolicy | null = cap === null || !isChainId(chain) ? null
    : { chain, pctOfGratuity: Number(pct), maxAmount: cap,
      maxMonths: Number(months), blockIfLoan: loan };
  const bad = next === null ? "bad-amount" : whyNotPolicy(next);
  const last = o.state.loanAsk.log.at(-1);
  return (
    <Card as="section" labelledBy="lr-pol" container pad="md">
      <SectionHeader level={2} id="lr-pol" title={say("pol.title")} />
      <p className={s.muted}>{say("pol.sub")}</p>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        if (next === null || bad !== null) return;
        o.act({ type: "lr-policy", policy: next, by: o.me,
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
        <label className={s.field}>{say("pol.months")}
          <input inputMode="numeric" value={months} readOnly={!gm}
            onChange={(e) => setMonths(e.target.value)} /></label>
        <label className={s.check}>
          <span><input type="checkbox" checked={loan} disabled={!gm}
            onChange={(e) => setLoan(e.target.checked)} />{" "}
          {say("pol.loan")}</span></label>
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
