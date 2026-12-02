import { PageHead } from "../ui/templates";
import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { StatusChip, type KitTone } from "../ui/kit";
import type { Say } from "./words";
import s from "./bulk.module.css";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: number | bigint }) {
  return <Money value={fils(BigInt(p.n))} size="sm" />;
}

/**
 * An amount field. While amounts are hidden it shows the mask and
 * cannot be edited, so no figure is on screen in an input either.
 */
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

/** The label on every screen and file of a resettlement run. */
export function NotPayroll(p: { say: Say }) {
  return <span data-state="not-payroll">
    <StatusChip tone="neutral">{p.say("not.payroll")}</StatusChip>
  </span>;
}

/** The tone of each state word: the word says it, the tone helps. */
const TONE: Record<string, KitTone> = {
  booked: "positive", paid: "positive", waiting: "attention",
  "signed-off": "info", declined: "critical", problem: "critical",
  undone: "neutral",
};

export function Status(p: { state: string; say: Say }) {
  return <span data-state={p.state}>
    <StatusChip tone={TONE[p.state] ?? "neutral"}>
      {p.say(`st.${p.state}`)}</StatusChip>
  </span>;
}
