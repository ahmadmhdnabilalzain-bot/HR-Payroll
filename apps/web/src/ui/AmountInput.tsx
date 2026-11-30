import type { Fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { parseAmountInput } from "../i18n/amount-input";
import { isFils } from "../signoff/helpers";
import { amountsHidden, MONEY_MASK } from "./mask";
import s from "./payform.module.css";

/** An amount typed in dirhams, in whole fils; null when it is not one. */
export function tryAmt(text: string): number | null {
  try {
    const n = Number(parseAmountInput(text));
    return isFils(n) ? n : null;
  } catch {
    return null;
  }
}

/** An amount field that shows the mask, and cannot be edited, while
 * amounts are hidden: no figure is on screen in an input either. */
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

/** An amount typed in AED, in fils; null when it is not one. */
export function filsOfInput(text: string): Fils | null {
  try {
    return parseAmountInput(text);
  } catch {
    return null;
  }
}
