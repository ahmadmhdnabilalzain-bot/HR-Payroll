import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import type { Fils } from "./model";
import type { Say, WordKey } from "./words";
import s from "./subscriptions.module.css";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: Fils }) {
  return <Money value={fils(BigInt(p.n))} size="sm" tween={false} />;
}

/** An amount field: masked and read-only while amounts are hidden. */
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
      <h1 className={s.h1}>{p.title}</h1>
      {p.children}
    </div>
  );
}

const TABS: [WordKey, string[]][] = [
  ["tab.home", []], ["tab.contracts", ["contracts"]],
  ["tab.billing", ["billing"]], ["tab.renewals", ["renewals"]],
  ["tab.plans", ["plans"]], ["tab.statements", ["statements"]],
];

/** The pages of Subscriptions, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say }) {
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={s.tabs}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("subscriptions", ...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
              {p.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

export function Status(p: { state: string; word: string }) {
  return <span className={s.status} data-state={p.state}>{p.word}</span>;
}

export const Back = (p: { say: Say; k: WordKey; rest: string[] }) => (
  <p className={s.muted}>
    <a href={hrefOf("subscriptions", ...p.rest)}>{p.say(p.k)}</a>
  </p>
);

/** A refusal in words, read out when it appears. */
export const Err = (p: { text: string }) => p.text === "" ? null
  : <p className={s.error} role="alert">{p.text}</p>;

/** A contract's state as the status chip's data-state. */
export const CHIP: Record<string, string> = { active: "issued",
  paused: "waiting", cancelled: "void", ended: "declined" };
