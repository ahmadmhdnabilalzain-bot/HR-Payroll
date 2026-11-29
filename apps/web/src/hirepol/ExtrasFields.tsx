import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Picker } from "../people/Picker";
import h from "../people/hiring/hiring.module.css";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { filsOfText, type ExtrasForm } from "./form";
import { ALLOWANCES, NATIONALITIES, packageTotal, type LibEntry,
  type Package } from "./model";
import { useWords } from "./words";

/**
 * "Package and requirements" on Request a hire (24cc): the template to
 * start from, the allowance breakdown, the years asked, the nationality
 * asked (a pick, with "Does not matter") and the reason in words. While
 * amounts are hidden the allowance fields show the mask and cannot be
 * edited, so no figure is on screen in an input either.
 */
export function ExtrasFields(p: { f: ExtrasForm; lib: readonly LibEntry[];
  onChange(f: ExtrasForm): void; onTemplate(id: string): void }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const hidden = amountsHidden(state);
  const { f } = p;
  const pkg = Object.fromEntries(ALLOWANCES.map((k) =>
    [k, filsOfText(f.pkg[k]) ?? 0])) as Package;
  return (
    <section className={h.group} aria-labelledby="hf-gx">
      <h2 id="hf-gx" className={h.section}>{say("form.title")}</h2>
      <div className={`${h.field} ${h.wide}`}>
        <span>{say("form.template")}</span>
        <Picker label={say("form.template")} value={f.templateId}
          onChange={p.onTemplate}
          options={p.lib.map((e) => ({ value: e.id, label: e.title }))} />
        <small>{say("form.templateHelp")}</small>
      </div>
      {ALLOWANCES.map((k) => (
        <label key={k} className={h.field}>
          <span>{say(`pkg.${k}`)}</span>
          <input value={hidden ? MONEY_MASK : f.pkg[k]} dir="ltr"
            readOnly={hidden} inputMode="decimal" onChange={(e) =>
              p.onChange({ ...f, pkg: { ...f.pkg, [k]: e.target.value } })} />
          <small>{k === "basic" ? say("form.basicHelp")
            : say("form.aed")}</small>
        </label>))}
      <div className={h.field}>
        <span>{say("pkg.total")}</span>
        <Money value={fils(BigInt(packageTotal(pkg)))} size="md" />
        <small>{say("form.perMonth")}</small>
      </div>
      <label className={h.field}>
        <span>{say("form.years")}</span>
        <input type="number" inputMode="numeric" min={0} max={40}
          value={f.years} onChange={(e) =>
            p.onChange({ ...f, years: e.target.value })} />
      </label>
      <div className={h.field}>
        <span>{say("form.nat")}</span>
        <Picker label={say("form.nat")} value={f.nationality}
          onChange={(v) => p.onChange({ ...f, nationality: v })}
          options={NATIONALITIES.map(([c, en, ar]) => ({ value: c,
            label: lang === "ar" ? ar : en }))} />
        <small>{say("form.natHelp")}</small>
      </div>
      <label className={`${h.field} ${h.wide}`}>
        <span>{say("form.reason")}</span>
        <textarea rows={3} maxLength={300} value={f.reasonNote}
          onChange={(e) => p.onChange({ ...f, reasonNote: e.target.value })}
        />
        <small>{say("form.reasonHelp")}</small>
      </label>
    </section>
  );
}
