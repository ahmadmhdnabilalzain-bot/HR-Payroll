import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { parseAmountInput } from "../i18n/amount-input";
import { isFils } from "../payrun/flow/model";
import { AmountInput as SharedAmountInput } from "../ui/AmountInput";
import { StatusChip, type KitTone } from "../ui/kit";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import type { LoanState } from "./model";
import type { Say } from "./words";
import s from "./loanask.module.css";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: number; size?: "md" | "sm" }) {
  return <Money value={fils(BigInt(p.n))} size={p.size ?? "sm"} />;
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

/** The page: the shared page head, then the body in a grid. */
export function Page(p: { title: string; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} />
      {p.children}
    </div>
  );
}

/** Each state has its tone and its word; the word is the status. */
const TONE: Record<LoanState, KitTone> = { waiting: "attention",
  "signed-off": "info", paid: "positive", declined: "critical",
  withdrawn: "neutral" };

export function Status(p: { state: LoanState; say: Say }) {
  return <StatusChip tone={TONE[p.state]}>
    {p.say(`st.${p.state}`)}</StatusChip>;
}
