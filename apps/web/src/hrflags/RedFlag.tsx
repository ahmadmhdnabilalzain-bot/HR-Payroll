import { useMemo, type ReactNode } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey, T } from "../i18n/t";
import { Icon } from "../ui/Icon";
import { StatusPill } from "../ui/templates";
import { flagsOf, personFlags, type PersonFlag, type PersonFlags }
  from "./flags";
import { payPolicyOf } from "./state";
import s from "./flags.module.css";

/**
 * A red flag (24bk): the stop tone, an icon, a bold word. The word
 * says what is wrong, so the state never rests on colour alone.
 */
export function RedFlag(p: { children: ReactNode; big?: boolean }) {
  return (
    <span className={`${s.flag} ${p.big === true ? s.big : ""}`}
      data-flag="red">
      <Icon name="alert" size={p.big === true ? 18 : 14} />
      <StatusPill tone="stop">{p.children}</StatusPill>
    </span>
  );
}

const WORD: Record<PersonFlag["kind"], MessageKey> = {
  "no-account": "flags.wNoAccount",
  "invalid-account": "flags.wInvalidAccount",
  unjustified: "flags.wUnjustified",
  "below-standard": "flags.wBelow",
};

/** The flag's words, with a day count where days apply. */
export function flagWord(t: T, f: PersonFlag): string {
  const n = f.dates.length;
  return t(WORD[f.kind], { count: n });
}

/** The flags of everyone, once per render of the caller. */
export function useFlags(): PersonFlags[] {
  const { data, state } = useDemo();
  return useMemo(() => personFlags(data, state), [data, state]);
}

/** The red flags beside one person's name. Nothing when none. */
export function FlagsFor(p: { employeeId: string;
  all?: readonly PersonFlags[] }) {
  const { t } = useLocale();
  const own = useFlags();
  const flags = flagsOf(p.all ?? own, p.employeeId);
  if (flags.length === 0) return null;
  return (
    <span className={s.stack}>
      {flags.map((f) => (
        <RedFlag key={f.kind}>{flagWord(t, f)}</RedFlag>))}
    </span>
  );
}

/** What the pay run does with a person who has no usable account. */
export function useAccountPolicyText(): string {
  const { t } = useLocale();
  const { state } = useDemo();
  const k = payPolicyOf(state).noAccountPolicy;
  return t(k === "hold" ? "flags.polHoldDoes" : k === "manual"
    ? "flags.polManualDoes" : "flags.polNextDoes");
}
