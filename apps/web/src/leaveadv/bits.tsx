import { PageHead } from "../ui/templates";
import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { parseAmountInput } from "../i18n/amount-input";
import { isFils } from "../payrun/flow/model";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { Money } from "../ui/Money";
import s from "../otherpay/otherpay.module.css";
import type { AdvState } from "./model";
import type { Say } from "./words";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: number }) {
  return <Money value={fils(BigInt(p.n))} size="sm" />;
}

/** An amount typed in dirhams, in whole fils; null when it is not one. */
export function tryAmt(text: string): number | null {
  try {
    const n = Number(parseAmountInput(text));
    return isFils(n) ? n : null;
  } catch {
    return null;
  }
}

/** An amount field that shows the mask, and cannot be edited, while
 * amounts are hidden: no figure is on screen in an input either. */
export function AmountInput(p: { label: string; value: string;
  onChange: (v: string) => void }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  return (
    <label className={s.field}>{p.label}
      <input value={hidden ? MONEY_MASK : p.value} readOnly={hidden}
        inputMode="decimal" dir="ltr"
        onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}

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
