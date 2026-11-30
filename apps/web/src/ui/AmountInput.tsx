import type { Fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { parseAmountInput } from "../i18n/amount-input";
import { isFils } from "../signoff/helpers";
import { amountsHidden, MONEY_MASK } from "./mask";
import f from "./payform.module.css";

/** An amount typed in dirhams, in whole fils; null when it is not one. */
export function tryAmt(text: string): number | null {
  try {
    const n = Number(parseAmountInput(text));
    return isFils(n) ? n : null;
  } catch {
    return null;
  }
}

/**
 * The one amount field. While amounts are hidden (Hide amounts, or the
 * IT role) it shows the mask and cannot be edited, so no figure sits in
 * an input either. The label wraps the input, so the name is the label;
 * `className` gives the label the screen's field look (the shared
 * payform look when left out; 44px tap target on the input comes from
 * that class).
 */
export function AmountInput(p: { label: string; value: string;
  onChange: (v: string) => void; className?: string | undefined;
  placeholder?: string | undefined; disabled?: boolean | undefined;
  id?: string | undefined }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  const shown = hidden && p.value.trim() !== "" ? MONEY_MASK : p.value;
  return (
    <label className={p.className ?? f.field} htmlFor={p.id}>{p.label}
      <input id={p.id} type="text" value={shown}
        readOnly={hidden} inputMode="decimal" dir="ltr"
        placeholder={hidden ? undefined : p.placeholder}
        disabled={p.disabled}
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
