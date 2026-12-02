import { useDemo } from "../demo/state";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { useW } from "./words";
import type { TermsDraft } from "./draft";
import s from "./airticket.module.css";

/** The fields of one set of terms; the parent holds the draft. */
export function TermsForm(p: { value: TermsDraft; disabled: boolean;
  onChange: (v: TermsDraft) => void; prefix: string }) {
  const w = useW();
  const hidden = amountsHidden(useDemo().state);
  const v = p.value;
  const set = (o: Partial<TermsDraft>): void => p.onChange({ ...v, ...o });
  const id = (k: string): string => `${p.prefix}-${k}`;
  return (
    <div className={s.form}>
      <label className={s.field} htmlFor={id("route")}>{w("route")}
        <input id={id("route")} type="text" value={v.route}
          disabled={p.disabled}
          onChange={(e) => set({ route: e.target.value })} /></label>
      <label className={s.field} htmlFor={id("allow")}>{w("allowance")}
        <input id={id("allow")} type="text" inputMode="decimal"
          value={hidden ? MONEY_MASK : v.allowance} disabled={p.disabled}
          readOnly={hidden} dir="ltr"
          onChange={(e) => set({ allowance: e.target.value })} /></label>
      <label className={s.field} htmlFor={id("every")}>{w("every")}
        <input id={id("every")} type="text" inputMode="numeric"
          value={v.everyMonths} disabled={p.disabled}
          onChange={(e) => set({ everyMonths: e.target.value })} /></label>
      <label className={s.field} htmlFor={id("cabin")}>{w("cabin")}
        <select id={id("cabin")} value={v.cabin} disabled={p.disabled}
          onChange={(e) => set({ cabin: e.target.value === "business"
            ? "business" : "economy" })}>
          <option value="economy">{w("economy")}</option>
          <option value="business">{w("business")}</option>
        </select></label>
      <fieldset className={s.fieldset}>
        <legend className={s.legend}>{w("covered")}</legend>
        <label className={s.check}><input type="checkbox" checked={v.self}
          disabled={p.disabled}
          onChange={(e) => set({ self: e.target.checked })} />{" "}
        {w("self")}</label>
        <label className={s.check}><input type="checkbox" checked={v.spouse}
          disabled={p.disabled}
          onChange={(e) => set({ spouse: e.target.checked })} />{" "}
        {w("spouse")}</label>
        <label className={s.field} htmlFor={id("kids")}>{w("children")}
          <input id={id("kids")} type="text" inputMode="numeric"
            value={v.children} disabled={p.disabled}
            onChange={(e) => set({ children: e.target.value })} /></label>
      </fieldset>
      <label className={s.field} htmlFor={id("forfeit")}>{w("forfeit")}
        <input id={id("forfeit")} type="text" inputMode="numeric"
          value={v.forfeit} disabled={p.disabled}
          onChange={(e) => set({ forfeit: e.target.value })} /></label>
      <label className={s.check}><input type="checkbox" checked={v.cashInLieu}
        disabled={p.disabled}
        onChange={(e) => set({ cashInLieu: e.target.checked })} />{" "}
      {w("cash")}</label>
    </div>
  );
}
