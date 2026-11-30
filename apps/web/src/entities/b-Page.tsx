import type { ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { PageHead } from "../ui/templates";
import { ENTITIES } from "./data";
import s from "./fx.module.css";
import t from "../ui/templates/templates.module.css";

/** The page frame of the rates, pay and ledger screens. */
export function Page(p: { title: string; children: ReactNode }) {
  return (
    <div className={t.page}>
      <PageHead title={p.title} />
      {p.children}
    </div>
  );
}

/** Chooses one entity of the group (the bank only when allowed). */
export function EntityPicker(p: { label: string; value: string;
  bank: boolean; onChange: (id: string) => void }) {
  const { lang } = useLocale();
  return (
    <label className={s.field}>{p.label}
      <select value={p.value} onChange={(e) => p.onChange(e.target.value)}>
        {ENTITIES.filter((e) => p.bank || e.id !== "e-bank").map((e) => (
          <option key={e.id} value={e.id}>{e.name[lang]}</option>))}
      </select>
    </label>
  );
}
