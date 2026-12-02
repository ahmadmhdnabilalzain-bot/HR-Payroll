import type { ReactNode } from "react";
import { fils } from "@payroll/engine";
import { parseAmountInput } from "../i18n/amount-input";
import { isFils } from "../payrun/flow/model";
import { AmountInput as SharedAmountInput } from "../ui/AmountInput";
import { Money } from "../ui/Money";
import { StatusChip, type KitTone } from "../ui/kit";
import { PageHead } from "../ui/templates";
import s from "./leaveadv.module.css";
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

/** The shared amount field (ui/AmountInput), in this screen's look. */
export function AmountInput(p: { label: string; value: string;
  onChange: (v: string) => void }) {
  return <SharedAmountInput {...p} className={s.field} />;
}

/** The page head (title, lede) and the body, on the kit's grid. */
export function Page(p: { title: string; lede?: string | undefined;
  actions?: ReactNode; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} lede={p.lede} actions={p.actions} />
      {p.children}
    </div>
  );
}

/** The label on every screen and export of the payment of an advance. */
export function NotPayroll(p: { say: Say }) {
  return <span data-state="not-payroll">
    <StatusChip tone="neutral">{p.say("not.payroll")}</StatusChip>
  </span>;
}

const TONE: Record<AdvState, KitTone> = {
  waiting: "attention",
  "signed-off": "info",
  paid: "positive",
  declined: "critical",
  withdrawn: "neutral",
};

export function Status(p: { state: AdvState; say: Say }) {
  return <span data-state={p.state}>
    <StatusChip tone={TONE[p.state]}>{p.say(`st.${p.state}`)}</StatusChip>
  </span>;
}
