import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import type { Fils } from "./model";
import type { Mfg } from "./useMfg";
import type { Say, WordKey } from "./words";
import s from "./mfg.module.css";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: Fils }) {
  return <Money value={fils(BigInt(p.n))} size="sm" tween={false} />;
}

/** An amount field. While amounts are hidden it shows the mask and
 * cannot be edited, so no figure is on screen in an input either. */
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

/** The page frame: one heading per page, always. */
export function Page(p: { title: string; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <h1 className={s.h1}>{p.title}</h1>
      {p.children}
    </div>
  );
}

const TABS: [WordKey, string[]][] = [
  ["tab.home", []], ["tab.parts", ["parts"]], ["tab.boms", ["boms"]],
  ["tab.routings", ["routings"]], ["tab.orders", ["orders"]],
  ["tab.mrp", ["mrp"]], ["tab.capacity", ["capacity"]],
  ["tab.costing", ["costing"]],
];

/** The pages of Manufacturing, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say }) {
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={s.tabs}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("mfg", ...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
              {p.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** The one honest line on every page: standard cost, no claim. */
export function Method(p: { say: Say }) {
  return <p className={s.honest}>{p.say("method.line")}</p>;
}

/** A refused step, in words: a bad or closed day, or "check it". */
export function WhyLine(p: { why: string | null; say: Say }) {
  if (p.why === null) return null;
  const key = `why.${p.why}` as WordKey;
  return <p className={s.error} role="alert">{p.say(key)}</p>;
}

export const crumb = (st: Mfg, key: WordKey, rest: string[]): ReactNode => (
  <p className={s.muted}>
    <a href={hrefOf("mfg", ...rest)}>{st.say(key)}</a>
  </p>
);

/** The page a seat without access sees: a heading and one line. */
export function Wall(p: { st: Mfg }) {
  return (
    <Page title={p.st.say("wall.title")}>
      <p className={s.note}>{p.st.say("wall.body")}</p>
    </Page>
  );
}
