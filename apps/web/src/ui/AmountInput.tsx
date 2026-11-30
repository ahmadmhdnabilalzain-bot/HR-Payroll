import { useDemo } from "../demo/state";
import { amountsHidden, MONEY_MASK } from "./mask";

/**
 * The one amount field. While amounts are hidden (Hide amounts, or the
 * IT role) it shows the mask and cannot be edited, so no figure sits in
 * an input either. The label wraps the input, so the name is the label;
 * the caller's `className` gives the label the screen's field look
 * (44px tap target on the input comes from that class).
 */
export function AmountInput(p: { label: string; value: string;
  onChange: (v: string) => void; className?: string | undefined;
  placeholder?: string | undefined; disabled?: boolean | undefined;
  id?: string | undefined }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  const shown = hidden && p.value.trim() !== "" ? MONEY_MASK : p.value;
  return (
    <label className={p.className} htmlFor={p.id}>{p.label}
      <input id={p.id} type="text" value={shown}
        readOnly={hidden} inputMode="decimal" dir="ltr"
        placeholder={hidden ? undefined : p.placeholder}
        disabled={p.disabled}
        onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}
