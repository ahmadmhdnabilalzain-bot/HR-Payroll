import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import s from "../payables/payables.module.css";
import type { Fils } from "./model";
import type { Pur } from "./usePur";
import type { Say, WordKey } from "./words";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: Fils }) {
  return <Money value={fils(BigInt(p.n))} size="sm" />;
}

/** An amount field; a masked read-only box while amounts are hidden. */
export function AmountInput(p: { label: string; value: string;
  onChange: (v: string) => void; placeholder?: string }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  return (
    <label className={s.field}>{p.label}
      <input value={hidden ? MONEY_MASK : p.value} readOnly={hidden}
        inputMode="decimal" dir="ltr"
        {...(hidden || p.placeholder === undefined ? {}
          : { placeholder: p.placeholder })}
        onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}

export function Page(p: { title: string; children?: ReactNode }) {
  return (
    <div className={s.wrap}>
      <h1 className={s.h1}>{p.title}</h1>
      {p.children}
    </div>
  );
}

const TABS: [WordKey, string[]][] = [
  ["tab.home", []], ["tab.req", ["requisitions"]], ["tab.rfq", ["rfq"]],
  ["tab.orders", ["orders"]], ["tab.receipts", ["receipts"]],
  ["tab.bills", ["bills"]], ["tab.commit", ["commitments"]],
  ["tab.perf", ["performance"]], ["tab.settings", ["settings"]],
];

/** The pages of Purchase, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say }) {
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={s.tabs}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("purchase", ...rest)}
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

export const crumb = (pur: Pur, key: WordKey, rest: string[]): ReactNode => (
  <p className={s.muted}>
    <a href={hrefOf("purchase", ...rest)}>{pur.say(key)}</a>
  </p>
);

/** Whole fils as the plain text an amount input starts with. */
export { plainAmt, tryAmt } from "../payables/util";
