import type { ReactNode } from "react";
import type { RequestTypeId } from "../demo/data/signing-types";
import { useDemo } from "../demo/state";
import { stepsFor } from "../asks/model";
import { useLocale } from "../i18n/LocaleProvider";
import { CATEGORY_LABEL, type Category } from "./library";
import { ruleLabel } from "./model";
import s from "../asks/asks.module.css";

/**
 * One template as a card: its name, category and what it is for, who
 * signs and in which order (numbered, from the Who-signs table as HR
 * has it now), the closest rule it follows, and its actions.
 */
export function Card(p: { id: string; name: string; category: Category;
  summary: string; signing: RequestTypeId; sample: boolean;
  children: ReactNode }) {
  const { data, state } = useDemo();
  const { t, lang } = useLocale();
  const steps = stepsFor(data, state, p.signing);
  return (
    <li className={s.card} data-card={p.id}>
      <span className={s.cardName}>{p.name}</span>
      <span className={s.muted}>{CATEGORY_LABEL[p.category][lang]}</span>
      <span>{p.summary}</span>
      <div>
        <span className={s.muted}>{t("mailmerge.signedBy")}</span>
        {steps.length === 0 ? <p className={s.warn}>
          {t("mailmerge.noChain")}</p> : (
          <ol className={s.muted} data-chain={p.id}>
            {steps.map((x, i) => (
              <li key={i}>{data.signing.roleText[x.role]}</li>))}
          </ol>)}
        <span className={s.muted}>{t("mailmerge.rule",
          { rule: ruleLabel(data, p.signing) })}</span>
      </div>
      {p.sample && <span className={s.muted}>
        {t("mailmerge.sampleNote")}</span>}
      <div className={s.actions}>{p.children}</div>
    </li>
  );
}
