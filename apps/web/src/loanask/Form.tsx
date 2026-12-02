import { fils, formatAed } from "@payroll/engine";
import { useState } from "react";
import { ExplainLink } from "../components/explain";
import { hrefOf } from "../demo/route";
import { accruedOn } from "../gratacc/ledger";
import { formatMonth } from "../i18n/format";
import { monthKeyOf } from "../leaveadv/model";
import { requestState } from "../pay/derive";
import { usePay } from "../pay/load";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { Gift } from "../ui/kit/icons";
import { useMaskText } from "../ui/mask";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { AmountInput, Page, tryAmt } from "./bits";
import { limitExplain } from "./explain";
import { isOpen, limitOf, whyNotRequest } from "./model";
import { idOf } from "./state";
import { useLoan } from "./useLoan";
import s from "./loanask.module.css";

/**
 * Ask for a loan from the portal. The limit is worked out before the
 * form is sent: the engine's accrued gratuity on the demo's today, put
 * through the company's own policy. With no limit the screen says why
 * ("Not computed") and the send is refused with the same words.
 */
export function LoanForm() {
  const o = useLoan();
  const { say, data, state, policy, me } = o;
  const pay = usePay();
  const toast = useToast();
  const mask = useMaskText();
  const [amount, setAmount] = useState("");
  const [months, setMonths] = useState("6");
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState("");
  if (!o.ask) return <Outside />;
  const today = data.payCalendar().asOf;
  const g = accruedOn(data, state, me, today);
  const accrued = g.accrued === null ? null : Number(g.accrued);
  const lim = limitOf(policy, accrued);
  const nextRun = monthKeyOf(pay.nextRun);
  const openLoan = pay.loans.some((l) => l.employeeId === me &&
    l.status !== "closed") || state.payRequests.some((r) =>
    r.employeeId === me && (r.kind === "loan" || r.kind === "advance") &&
    ["waiting", "agreed"].includes(requestState(state, r)));
  const openOne = state.loanAsk.items.some((x) => x.employeeId === me &&
    isOpen(x, nextRun));
  const amt = tryAmt(amount);
  const aed = (n: number): string => formatAed(fils(BigInt(n)));
  const input = { employeeId: me, amount: amt ?? 0,
    months: Number(months), reason: reason.trim() };
  const why = (): string => say(`out.${g.outcome}`);
  const send = (): void => {
    const no = amt === null ? "bad-amount" : whyNotRequest(input, policy,
      { limit: lim.limit, openOne, openLoan });
    if (no !== null) {
      setProblem(say(`why.${no}`));
      return;
    }
    const id = idOf(state.loanAsk.seq);
    o.act({ type: "lr-send", input, accrued, openLoan, nextRun, by: me,
      on: o.stamp() });
    toast.show(say("toast.sent"));
    location.hash = hrefOf("loanask", id);
  };
  const lines = [
    ...(policy.pctOfGratuity > 0 ? [say("form.pct",
      { pct: policy.pctOfGratuity })] : []),
    ...(policy.maxAmount > 0 ? [say("form.cap",
      { cap: aed(policy.maxAmount) })] : []),
    lim.limit === null ? say("form.noLimit", { why:
      policy.pctOfGratuity > 0 ? why() : say("lim.noPolicy") })
      : say("form.yours", { cap: aed(lim.limit) }),
    say("form.maxMonths", { n: policy.maxMonths })];
  return (
    <Page title={say("form.title")}>
      <Card informational pad="md">
        <p className={s.lede}>{say("form.lede")}</p>
      </Card>
      <Card as="section" labelledBy="lr-lim" pad="md">
        <SectionHeader level={2} id="lr-lim" title={say("form.limits")} />
        {accrued === null ? (
          <p className={s.body}>{say("form.notAccrued", { why: why() })}</p>
        ) : (
          <StatTile flat icon={Gift}
            label={say("form.accrued", { amount: "" })}
            value={<Money value={fils(BigInt(accrued))} size="md" />} />
        )}
        <ul className={s.rows}>
          {lines.map((x) => <li key={x} className={s.row}>{mask(x)}</li>)}
        </ul>
        <p className={s.muted}>{say("form.policy")}{" "}
          <ExplainLink explanation={limitExplain({ policy, accrued,
            limit: lim.limit, basis: lim.basis, date: o.day(today),
            name: o.who(me), say })}>{say("form.explain")}</ExplainLink>
        </p>
      </Card>
      <Card container pad="md">
        <form className={s.form} noValidate onSubmit={(e) => {
          e.preventDefault();
          send();
        }}>
          <AmountInput label={say("form.amount")} value={amount}
            onChange={setAmount} />
          <label className={s.field}>{say("form.months")}
            <input inputMode="numeric" value={months}
              onChange={(e) => setMonths(e.target.value)} /></label>
          <p className={s.muted}>{say("form.recoverFrom",
            { month: formatMonth(nextRun, o.lang) })}</p>
          <label className={s.field}>{say("form.reason")}
            <textarea value={reason} maxLength={300}
              onChange={(e) => setReason(e.target.value)} /></label>
          {problem !== "" && <p className={s.error} role="alert">{problem}
          </p>}
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {say("form.send")}</button>
          </div>
        </form>
      </Card>
    </Page>
  );
}
