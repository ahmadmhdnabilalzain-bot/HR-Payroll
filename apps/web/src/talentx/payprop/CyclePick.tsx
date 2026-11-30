import { useLocale } from "../../i18n/LocaleProvider";
import type { CycleChoice } from "./source";
import s from "./payprop.module.css";
import { sayIn } from "./words";

/** The appraisal cycle chooser shared by the three pages. */
export function CyclePick(p: { choices: CycleChoice[]; value: string;
  onChange(id: string): void }) {
  const say = sayIn(useLocale().lang);
  return (
    <label className={s.field}>{say("cycle")}
      <select className={s.input} value={p.value}
        onChange={(e) => p.onChange(e.target.value)}>
        {p.choices.map((c) => <option key={c.id} value={c.id}>{c.name}
        </option>)}
      </select>
    </label>
  );
}
