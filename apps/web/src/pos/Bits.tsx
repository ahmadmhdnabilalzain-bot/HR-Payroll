import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { StatusChip, type KitTone } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { DENOMS, type Counts, type Fils } from "./model";
import { countTotal } from "./world";
import type { Say, WordKey } from "./words";
import s from "./pos.module.css";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: Fils }) {
  return <Money value={fils(BigInt(p.n))} size="sm" tween={false} />;
}

/** A change in cash: a fall reads with the minus sign (U+2212). */
export function Signed(p: { n: number }) {
  return <Money value={fils(BigInt(p.n))} size="sm" tween={false}
    signed />;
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
 * the page. */
export function Page(p: { title: string; children: ReactNode;
  state?: string }) {
  const { t } = useLocale();
  return (
    <div className={s.wrap}>
      <PageHead title={p.title}
        state={{ word: p.state ?? t("tpl.stateOpen") }} />
      {p.children}
    </div>
  );
}

const TABS: [WordKey, string[]][] = [
  ["tab.till", ["till"]], ["tab.home", []], ["tab.sales", ["sales"]],
  ["tab.shifts", ["shifts"]], ["tab.returns", ["returns"]],
  ["tab.products", ["products"]], ["tab.setup", ["setup"]],
];

/** The pages of the till, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say; office: boolean }) {
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={s.tabs}>
        {TABS.filter(([, rest]) => p.office || (rest[0] !== "products" &&
          rest[0] !== "setup")).map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("pos", ...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
              {p.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** A status word as an icon and a word (never colour alone). */
const TONE: Record<string, KitTone> = { open: "info", closed: "neutral",
  on: "positive", off: "neutral", void: "critical", queued: "attention" };

export function Status(p: { state: string; word: string }) {
  return <StatusChip tone={TONE[p.state] ?? "neutral"}>{p.word}</StatusChip>;
}

export const Back = (p: { say: Say; k: WordKey; rest: string[] }) => (
  <p className={s.muted}>
    <a href={hrefOf("pos", ...p.rest)}>{p.say(p.k)}</a>
  </p>
);

/** A refusal in words, read out when it appears. */
export const Err = (p: { text: string }) => p.text === "" ? null
  : <p className={s.error} role="alert">{p.text}</p>;

/**
 * A cash count by denomination: a whole number for each note and coin,
 * its value beside it and the total under. While amounts are hidden the
 * values show the mask but the counts can still be typed.
 */
export function CountForm(p: { say: Say; value: Record<string, string>;
  onChange: (v: Record<string, string>) => void }) {
  const counts = countsOf(p.value);
  return (
    <div className={s.count}>
      <ul className={s.denoms}>
        {DENOMS.map((d, i) => (
          <li key={d} className={s.denom}>
            <span className={s.denomValue}><Amt n={d} /></span>
            <label className="visually-hidden" htmlFor={`d${d}`}>
              {p.say("count.of", { n: i + 1 })}</label>
            <input id={`d${d}`} inputMode="numeric" dir="ltr"
              value={p.value[String(d)] ?? ""} placeholder="0"
              onChange={(e) => p.onChange({ ...p.value,
                [String(d)]: e.target.value })} />
          </li>))}
      </ul>
      <p className={s.countTotal}><strong>{p.say("count.total")}</strong>{" "}
        <Amt n={countTotal(counts)} /></p>
    </div>
  );
}

/** The typed counts as numbers; anything that is not a count is 0. */
export function countsOf(v: Record<string, string>): Counts {
  const out: Counts = {};
  for (const [k, t] of Object.entries(v)) {
    const n = /^\d{1,6}$/.test(t.trim()) ? Number(t.trim()) : 0;
    if (n > 0) out[k] = n;
  }
  return out;
}

/** Counts that cannot stand (a typed value that is not a whole number). */
export const countsBad = (v: Record<string, string>): boolean =>
  Object.values(v).some((t) => t.trim() !== "" &&
    !/^\d{1,6}$/.test(t.trim()));
