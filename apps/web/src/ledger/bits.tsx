import { fils } from "@payroll/engine";
import { useCallback, type ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import type { Why } from "./periods";
import { accountOf } from "./accounts";
import type { Journal, SourceKey } from "./derive";
import { whyWord, type Say, type WordKey } from "./words";
import s from "./ledger.module.css";

/** "2110 Salaries payable": the code always with its words, so a bare
 * four-digit code is never read as an amount (ui/moneyScan.ts). */
export function useAcct(): (code: string) => string {
  const { lang } = useLocale();
  return useCallback((code) => {
    const a = accountOf(code);
    return a === undefined ? code
      : `${code} ${lang === "ar" ? a.nameAr : a.name}`;
  }, [lang]);
}

/** A page's column. */
export function Page(p: { children: ReactNode }) {
  return <div className={s.page}>{p.children}</div>;
}

/** The one line that says why a step was refused. */
export function WhyLine(p: { why: Why | null; say: Say }) {
  if (p.why === null) return null;
  return <p className={s.alert} role="alert">{p.say(whyWord(p.why))}</p>;
}

/** A debit or credit as a report cell: a blank for zero. */
export const cell = (v: bigint): { fils: ReturnType<typeof fils> } | "" =>
  v === 0n ? "" : { fils: fils(v) };

/** The source of a journal in words. */
export const sourceWord = (k: SourceKey): WordKey => `source.${k}`;

/** The state of a journal in words. */
export function stateWord(j: Journal, say: Say,
  numberOf: (id: string) => string): string {
  if (j.reversedBy !== null) return say("state.reversed",
    { n: numberOf(j.reversedBy) });
  if (j.reverses !== null) return say("state.reversal",
    { n: numberOf(j.reverses) });
  return say("state.posted");
}

/** Absolute value of a signed amount, as a bigint. */
export const abs = (v: bigint): bigint => v < 0n ? -v : v;
