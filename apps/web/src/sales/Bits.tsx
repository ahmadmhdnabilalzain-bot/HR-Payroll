import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { StatusChip, type KitTone } from "../ui/kit";
import type { Fils } from "./model";
import type { Say, WordKey } from "./words";
import s from "./sales.module.css";
import { PageHead, type Crumb } from "../ui/templates";

/** The tone of each document or receipt state: the word says it, the
 * tone and the icon only repeat it (never colour alone). */
const TONE: Record<string, KitTone> = { draft: "neutral",
  waiting: "attention", issued: "info", "part-paid": "attention",
  paid: "positive", void: "neutral", sent: "info", accepted: "positive",
  declined: "neutral" };

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: Fils }) {
  return <Money value={fils(BigInt(p.n))} size="sm" tween={false} />;
}

/**
 * An amount field. While amounts are hidden (the switch, or the IT
 * manager) it shows the mask and cannot be edited, so no figure is on
 * screen in an input either.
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

/** The shared D head (title at 28, breadcrumb, one state word) over
 * the page; `actions` holds at most one filled button. */
export function Page(p: { title: string; children: ReactNode;
  lede?: string; actions?: ReactNode; crumbs?: Crumb[] }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} lede={p.lede} actions={p.actions}
        crumbs={p.crumbs} />
      {p.children}
    </div>
  );
}

const TABS: [WordKey, string[]][] = [
  ["tab.home", []], ["tab.customers", ["customers"]],
  ["tab.quotes", ["quotes"]], ["tab.invoices", ["invoices"]],
  ["tab.receipts", ["receipts"]], ["tab.aging", ["aging"]],
];

/** The pages of Sales, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say }) {
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={s.tabs}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("sales", ...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
              {p.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** A state as a kit StatusChip: the word from the page, the tone by state. */
export function Status(p: { state: string; word: string }) {
  return <StatusChip tone={TONE[p.state] ?? "neutral"}>{p.word}</StatusChip>;
}

export const Back = (p: { say: Say; k: WordKey; rest: string[] }) => (
  <p className={s.muted}>
    <a href={hrefOf("sales", ...p.rest)}>{p.say(p.k)}</a>
  </p>
);

/** A refusal in words, read out when it appears. */
export const Err = (p: { text: string }) => p.text === "" ? null
  : <p className={s.error} role="alert">{p.text}</p>;
