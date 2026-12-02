import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { Card } from "../ui/kit";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import type { Fils } from "./model";
import { ROUNDING } from "./rules";
import type { Why } from "./plan";
import type { Stock } from "./useStock";
import type { Say, WordKey } from "./words";
import s from "./stock.module.css";
import { PageHead, type Crumb } from "../ui/templates";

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
  ["tab.home", []], ["tab.items", ["items"]],
  ["tab.movements", ["movements"]], ["tab.locations", ["locations"]],
  ["tab.transfers", ["transfers"]], ["tab.reservations", ["reservations"]],
  ["tab.counts", ["counts"]], ["tab.low", ["low"]],
  ["tab.receipts", ["receipts"]], ["tab.valuation", ["valuation"]],
  ["tab.byplace", ["by-place"]], ["tab.variances", ["variances"]],
];

/** The pages of Stock, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say }) {
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={s.tabs}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("stock", ...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
              {p.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** The valuation method, on every Stock screen and report. */
export function Method(p: { say: Say }) {
  return (
    <Card variant="flat" informational>
      <p className={s.methodText} data-method="average">
        {p.say("method.line", { rounding: p.say("method.rounding") })}
      </p>
    </Card>
  );
}

export const crumb = (st: Stock, key: WordKey, rest: string[]): ReactNode => (
  <p className={s.muted}>
    <a href={hrefOf("stock", ...rest)}>{st.say(key)}</a>
  </p>
);

/** The one line that says why a step was refused, in words. */
export function WhyLine(p: { why: Why | null; say: Say }) {
  if (p.why === null) return null;
  return <p className={s.error} role="alert">
    {p.say(`why.${p.why}` as WordKey)}</p>;
}

export { ROUNDING };
