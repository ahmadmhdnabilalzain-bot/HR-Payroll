import type { Fils } from "@payroll/engine";
import { useState } from "react";
import { formatDate } from "../../i18n/format";
import b from "../../ui/button.module.css";
import { Drawer } from "../../ui/Drawer";
import { Money } from "../../ui/Money";
import s from "../desk.module.css";
import { pctOf, type Flag, type RuleTotal } from "./flags";
import { useWords, type Say } from "./words";

/** One line of a working: words, or words with an amount. */
export type Step = { text: string } |
  { label: string; value: Fils; strong?: boolean };

const ruleLine = (say: Say, rule: Flag["rule"], lang: "en" | "ar"):
  Step[] => [
  { text: say("why.rule", { rule: say(`rule.${rule.id}.title`),
    article: rule.article }) },
  { text: rule.effect.kind === "full" ? say("why.full")
    : say("why.share", { pct: pctOf(rule) }) },
  { text: say("why.source", { source: rule.source.name,
    date: formatDate(rule.source.readOn, lang) }) }];

/** The working of one flag: inputs, rule, arithmetic, basis. */
export function flagSteps(say: Say, f: Flag, lang: "en" | "ar"): Step[] {
  return [
    { text: say("why.line", { account: f.line.account,
      ref: f.line.ref }) },
    ...ruleLine(say, f.rule, lang),
    { label: say("why.amount"), value: f.line.amount },
    ...(f.rule.effect.kind === "share"
      ? [{ label: say("why.allowed"), value: f.allowed }] : []),
    { label: say("why.disallowed"), value: f.disallowed, strong: true },
    { text: say("why.basis") }];
}

/** The working of one rule's total, or of all rules (rule = null). */
export function totalSteps(say: Say, t: readonly RuleTotal[],
  flags: readonly Flag[], total: Fils, lang: "en" | "ar"): Step[] {
  const one = t.length === 1 ? t[0]! : null;
  return [
    ...(one === null ? [] : ruleLine(say, one.rule, lang)),
    { text: say("why.count", { n: flags.length }) },
    ...flags.map((f): Step => ({ label: say("why.sum") + ": " +
      f.line.ref, value: f.disallowed })),
    { label: say("why.total"), value: total, strong: true },
    { text: say("why.basis") }];
}

/** "Why this figure": a button that opens the working in a drawer. */
export function Why(p: { name: string; steps: readonly Step[] }) {
  const [open, setOpen] = useState(false);
  const say = useWords();
  return (
    <>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        aria-label={`${say("why")}: ${p.name}`}
        onClick={() => setOpen(true)}>{say("why")}</button>
      <Drawer open={open} onClose={() => setOpen(false)}
        title={say("why.title")} lede={say("why.lede")}>
        <ul className={s.list}>
          {p.steps.map((x, i) => (
            <li key={i}>{"text" in x ? x.text : (
              <>{x.label} <Money value={x.value} size="sm" /></>)}</li>))}
        </ul>
      </Drawer>
    </>
  );
}
