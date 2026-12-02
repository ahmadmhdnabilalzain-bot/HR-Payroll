import { useId } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import { Card, SectionHeader } from "../ui/kit";
import { fieldsFor, GROUP_LABEL, type FieldGroup } from "./fields";
import s from "../asks/asks.module.css";
import m from "./mailmerge.module.css";

const ORDER: readonly FieldGroup[] = ["person", "job", "dates", "company",
  "pay"];

/**
 * The field picker: every field the viewer may use, in groups, as
 * buttons that put `{{field}}` into the text where the cursor is. The
 * pay group is not listed for anyone but HR and the General manager.
 */
export function FieldPicker(p: { onPick(key: string): void }) {
  const { state } = useDemo();
  const { lang, t } = useLocale();
  const id = useId();
  const all = fieldsFor(state.role);
  return (
    <Card as="section" labelledBy={id} variant="flat" container pad="md">
      <div className={m.stack}>
        <SectionHeader id={id} level={2} title={t("mailmerge.picker")} />
        {ORDER.map((g) => {
          const rows = all.filter((x) => x.group === g);
          if (rows.length === 0) return null;
          return (
            <div key={g} className={m.stack}>
              <p className={s.muted}>{GROUP_LABEL[g][lang]}</p>
              <div className={s.chips}>
                {rows.map((x) => (
                  <button key={x.key} type="button" className={s.chip}
                    data-field={x.key} onClick={() => p.onPick(x.key)}>
                    {x.label[lang]}
                  </button>))}
              </div>
            </div>);
        })}
      </div>
    </Card>
  );
}
