import { PageHead } from "../ui/templates";
import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { parseAmountInput } from "../i18n/amount-input";
import { isFils } from "../payrun/flow/model";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { Money } from "../ui/Money";
import s from "../ui/payform.module.css";
import { AmountInput, tryAmt } from "../ui/AmountInput";
import type { AdvState } from "./model";
import type { Say } from "./words";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: number }) {
  return <Money value={fils(BigInt(p.n))} size="sm" />;
}

export { AmountInput, tryAmt };

export function Page(p: { title: string; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} />
      {p.children}
    </div>
  );
}

/** The label on every screen and export of the payment of an advance. */
export function NotPayroll(p: { say: Say }) {
  return <span className={s.status} data-state="not-payroll">
    {p.say("not.payroll")}</span>;
}

export function Status(p: { state: AdvState; say: Say }) {
  return <span className={s.status} data-state={p.state}>
    {p.say(`st.${p.state}`)}</span>;
}
