import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { Explainable, type Explanation } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import type { Fils } from "./model";
import type { Contracts } from "./useContracts";
import type { Say, WordKey } from "./words";
import s from "./contracts.module.css";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: Fils }) {
  return <Money value={fils(BigInt(p.n))} size="sm" tween={false} />;
}

/** An amount field. While amounts are hidden it shows the mask and
 * cannot be edited, so no figure is on screen in an input either. */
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

/** The page: one heading, then the content. */
export function Page(p: { title: string; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} />
      {p.children}
    </div>
  );
}

/** The explain drawer's button: opens "Rules used" for the page. */
export function Rules(p: { ex: Explanation; say: Say }) {
  return (
    <Explainable explanation={p.ex} className={s.rules}>
      {p.say("rules.open")}
    </Explainable>
  );
}

const TABS: [WordKey, string[], boolean][] = [
  ["tab.home", [], false], ["tab.register", ["register"], false],
  ["tab.obligations", ["obligations"], false],
  ["tab.library", ["library"], true], ["tab.setup", ["setup"], true],
];

/** The pages of Contracts, one row; the current one is marked. */
export function Tabs(p: { at: string; c: Contracts }) {
  return (
    <nav aria-label={p.c.say("tab.label")}>
      <ul className={s.tabs}>
        {TABS.filter(([, , office]) => !office || p.c.canWork)
          .map(([k, rest]) => (
            <li key={k}>
              <a href={hrefOf("contracts", ...rest)}
                aria-current={(rest[0] ?? "") === p.at ? "page"
                  : undefined}>{p.c.say(k)}</a>
            </li>))}
      </ul>
    </nav>
  );
}

/** The one line that says why a step was refused, in words. */
export function WhyLine(p: { why: string | null; say: Say }) {
  if (p.why === null) return null;
  return <p className={s.error} role="alert">
    {p.say(`why.${p.why}` as WordKey)}</p>;
}

/** The status of a contract as a pill. */
export function Pill(p: { state: string; label: string }) {
  return <span className={s.status} data-state={p.state}>{p.label}</span>;
}

/** Said under every page that shows sign-off. */
export function SignNote(p: { say: Say }) {
  return <p className={s.honest}>{p.say("sign.note")}</p>;
}

export function crumb(c: Contracts, key: WordKey, rest: string[]):
  ReactNode {
  return <p className={s.muted}>
    <a href={hrefOf("contracts", ...rest)} className={s.tap}>
      {c.say(key)}</a></p>;
}
