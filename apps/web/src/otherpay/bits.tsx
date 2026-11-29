import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { parseAmountInput } from "../i18n/amount-input";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { isFils } from "../payrun/flow/model";
import type { OtherState } from "./model";
import type { Say } from "./words";
import s from "./otherpay.module.css";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: number }) {
  return <Money value={fils(BigInt(p.n))} size="sm" />;
}

/** An amount a person typed, in whole fils; null when it is not one. */
export function tryAmt(text: string): number | null {
  try {
    const n = Number(parseAmountInput(text));
    return isFils(n) ? n : null;
  } catch {
    return null;
  }
}

/**
 * An amount field. While amounts are hidden it shows the mask and
 * cannot be edited, so no figure is on screen in an input either.
 */
export function AmountInput(p: { label: string; value: string;
  onChange: (v: string) => void; readOnly?: boolean }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  return (
    <label className={s.field}>{p.label}
      <input value={hidden ? MONEY_MASK : p.value}
        readOnly={hidden || p.readOnly === true} inputMode="decimal"
        dir="ltr" onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}

export function Page(p: { title: string; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <h1 className={s.h1}>{p.title}</h1>
      {p.children}
    </div>
  );
}

/** The label that goes on every screen and export of these payments. */
export function NotPayroll(p: { say: Say }) {
  return <span className={s.status} data-state="not-payroll">
    {p.say("not.payroll")}</span>;
}

export function Status(p: { state: OtherState; say: Say }) {
  return <span className={s.status} data-state={p.state}>
    {p.say(`st.${p.state}`)}</span>;
}
