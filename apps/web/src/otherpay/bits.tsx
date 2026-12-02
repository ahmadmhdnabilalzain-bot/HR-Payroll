import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { parseAmountInput } from "../i18n/amount-input";
import { useDemo } from "../demo/state";
import { hrefOf } from "../demo/route";
import { PageHead } from "../ui/templates";
import type { HeaderState } from "../ui/templates";
import { StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { isFils } from "../payrun/flow/model";
import type { OtherState } from "./model";
import type { Say } from "./words";
import s from "./otherpay.module.css";
import v from "./view.module.css";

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
    <label className={v.field}>{p.label}
      <input value={hidden ? MONEY_MASK : p.value}
        readOnly={hidden || p.readOnly === true} inputMode="decimal"
        dir="ltr" onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}

export function Page(p: { title: string; children: ReactNode;
  state?: HeaderState; actions?: ReactNode;
  /** A page under the list: the list's name, linked in the crumbs. */
  up?: string }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} state={p.state} actions={p.actions}
        crumbs={p.up === undefined ? undefined
          : [{ label: p.up, href: hrefOf("otherpay") }]} />
      {p.children}
    </div>
  );
}

/** The label that goes on every screen and export of these payments. */
export function NotPayroll(p: { say: Say }) {
  return <StatusChip tone="neutral">{p.say("not.payroll")}</StatusChip>;
}

/** A state as a status chip: the word and its icon, never colour alone. */
const TONE: Record<OtherState, KitTone> = { draft: "neutral",
  waiting: "attention", "signed-off": "info", paid: "positive",
  declined: "critical" };

export function Status(p: { state: OtherState; say: Say }) {
  return <StatusChip tone={TONE[p.state]}>
    {p.say(`st.${p.state}`)}</StatusChip>;
}
